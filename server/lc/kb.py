"""Knowledge store, apart from client data: the curated file (read-only) + the owner's documents in data/kb.db.

Nothing in the client path writes here. Only /api/admin/kb does. An owner edit of a file entry is an overlay
row with the same id, a delete is a tombstone, so the file itself is never written.
Confirmations (settings 'kb_verified') count only while the text they were given for stays the same.
"""
from datetime import date

from .config import *
from .store import DOMAIN_NAMES, CTRL, clean, setting

CATEGORIES = {"legislatie": "Legislație", "jurisprudenta": "Jurisprudență", "modele": "Modele de acte",
              "opinii": "Opinii juridice", "referinta": "Documente de referință", "instructiuni": "Instrucțiuni"}
FILE_CATEGORY = "referinta"     # entries of the curated file carry no category of their own
LONG = 2000                     # longer texts stay out of the cached prompt; fragments are retrieved per question
MAX_TEXT = 500_000
DOC_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$")

kdb = sqlite3.connect(DATA / "kb.db", check_same_thread=False, isolation_level=None)
kdb.row_factory = sqlite3.Row
klock = threading.RLock()
with klock:
    kdb.execute("PRAGMA journal_mode=WAL")
    kdb.execute("""CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY, category TEXT NOT NULL, country TEXT NOT NULL,
      domain TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL, deadline TEXT DEFAULT '', source_title TEXT DEFAULT '',
      source_url TEXT DEFAULT '', deleted INTEGER DEFAULT 0, created INTEGER, updated INTEGER)""")

_kb = {"mtime": None, "data": {"version": "", "entries": []}}
_kb_lock = threading.Lock()


def _entry_hash(e):
    return hashlib.sha256(json.dumps([e.get("title"), e.get("text"), e.get("deadline"), e.get("source")],
                                     ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]


def kb_file():
    """The file as written by the curator; re-read when it changes. A half-written file keeps the last good copy."""
    with _kb_lock:
        try:
            m = KB_FILE.stat().st_mtime_ns
            if m != _kb["mtime"]:
                d = json.loads(KB_FILE.read_text())
                assert isinstance(d.get("entries"), list)
                _kb.update(mtime=m, data=d)
        except Exception as e:
            log("kb_error", type=type(e).__name__)
        return _kb["data"]


def _doc(r):
    e = {"id": r["id"], "category": r["category"], "country": r["country"], "domain": r["domain"], "title": r["title"],
         "text": r["text"], "source": {"title": r["source_title"] or r["title"], "url": r["source_url"]}, "origin": "owner"}
    if r["deadline"]:
        e["deadline"] = r["deadline"]
    return e


def _stale(e, mark, days):
    """Why the entry needs a consultant's look (PDF §5, „verificarea actualității legislației”), or "".
    Dates come only from a consultant's confirmation: nothing here guesses when a law changed."""
    if not mark or not mark.get("v"):
        return "neverificat"
    if not e["verified"]:
        return "text schimbat"
    if days:
        age = (datetime.now(timezone.utc).date() - date.fromisoformat(mark["at"])).days
        if age > days:
            return "verificare expirată"
    return ""


def kb():
    """File + owner documents, consultant confirmations applied. Only a consultant's confirmation makes an entry verified."""
    d = kb_file()
    with klock:
        rows = kdb.execute("SELECT * FROM docs").fetchall()
    over = {r["id"]: r for r in rows}
    marks = setting("kb_verified", {})
    days = setting("policy", {}).get("kb_review_days", 0)
    out = []
    for e in d["entries"]:
        if e.get("id") not in over:
            out.append({**e, "category": e.get("category") or FILE_CATEGORY, "origin": "file"})
    out += [_doc(r) for r in rows if not r["deleted"]]
    out = [e for e in out if e.get("country") != "RO"]   # scope: Moldova only; a Romanian entry stays out of the agent
    for e in out:
        m = marks.get(e.get("id"))
        e["verified"] = bool(m and m.get("h") == _entry_hash(e) and m.get("v"))
        if e["verified"]:
            e["verified_at"] = m.get("at")
        e["reviewed_at"] = m.get("at", "") if m and m.get("v") else ""
        e["stale"] = _stale(e, m, days)
    return {"version": d.get("version", ""), "entries": out}


def kb_index():
    return {e["id"]: e for e in kb()["entries"]}


def fold(s):
    return "".join(ch for ch in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(ch) != "Mn")


def kb_prompt_entries():
    return [e for e in kb()["entries"] if e["category"] != "instructiuni" and len(e.get("text") or "") <= LONG]


def kb_instructions():
    return [e["text"][:4000] for e in kb()["entries"] if e["category"] == "instructiuni"]


def excerpt(text, words, size):
    """The window of `size` characters with the most question words; the whole text when it is short."""
    if len(text) <= size:
        return text
    low, best, score = fold(text), 0, -1
    for at in range(0, len(text), max(1, size // 4)):
        win = low[at:at + size]
        s = sum(w[:5] in win for w in words)
        if s > score:
            best, score = at, s
    return text[best:best + size]


def kb_excerpts(question, country, n=3, size=6000):
    """[(id, fragment)] from the long documents that best match the question."""
    words = set(re.findall(r"[a-z0-9]{4,}", fold(question)))
    scored = []
    for e in kb()["entries"]:
        if e["category"] == "instructiuni" or len(e.get("text") or "") <= LONG or (country and e["country"] not in (country, "MD+RO")):
            continue
        low = fold(e["title"] + " " + e["text"])
        s = sum(w[:5] in low for w in words)
        if s:
            scored.append((s, e["id"], e))
    scored.sort(key=lambda x: (-x[0], x[1]))
    return [(i, excerpt(e["text"], words, size)) for _, i, e in scored[:n]]


def kb_error(b):
    """Why a document body cannot be saved, or None."""
    if b.get("category") not in CATEGORIES:
        return "Alegeți categoria."
    if not clean(b.get("title"), 200):
        return "Completați titlul."
    if not (isinstance(b.get("text"), str) and b["text"].strip()):
        return "Documentul nu are text."
    if len(b["text"]) > MAX_TEXT:
        return "Documentul e prea lung."
    if b.get("country", "MD") not in ("MD", "MD+RO"):   # MD+RO: only the entries that also bind Moldova
        return "Domeniul de acoperire: Republica Moldova."
    if b.get("domain", "Altele") not in DOMAIN_NAMES:
        return "Domeniu necunoscut."
    return None


def kb_save(b):
    """Create (no id) or edit (id of a file entry or a document). Returns the id, or None for an unknown id."""
    kid, t = b.get("id"), now_ms()
    if kid is not None and (not isinstance(kid, str) or kid not in kb_index()):
        return None
    kid = kid or "DOC-" + secrets.token_hex(4)
    row = (kid, b["category"], b.get("country", "MD"), b.get("domain", "Altele"), clean(b["title"], 200),
           CTRL.sub("", b["text"]).strip(), clean(b.get("deadline"), 200), clean(b.get("source_title"), 300),
           clean(b.get("source_url"), 500), t, t)
    with klock:
        kdb.execute("""INSERT INTO docs(id,category,country,domain,title,text,deadline,source_title,source_url,deleted,created,updated)
          VALUES(?,?,?,?,?,?,?,?,?,0,?,?) ON CONFLICT(id) DO UPDATE SET category=excluded.category, country=excluded.country,
          domain=excluded.domain, title=excluded.title, text=excluded.text, deadline=excluded.deadline,
          source_title=excluded.source_title, source_url=excluded.source_url, deleted=0, updated=excluded.updated""", row)
    return kid


def kb_delete(kid):
    """False for an unknown id. A file entry leaves a tombstone; a document is removed."""
    if not isinstance(kid, str) or kid not in kb_index():
        return False
    in_file = any(e.get("id") == kid for e in kb_file()["entries"])
    t = now_ms()
    with klock:
        if in_file:
            kdb.execute("""INSERT INTO docs(id,category,country,domain,title,text,deleted,created,updated) VALUES(?,?,'MD+RO','Altele','','',1,?,?)
              ON CONFLICT(id) DO UPDATE SET deleted=1, updated=excluded.updated""", (kid, FILE_CATEGORY, t, t))
        else:
            kdb.execute("DELETE FROM docs WHERE id=?", (kid,))
    return True
