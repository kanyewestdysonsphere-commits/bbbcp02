"""Client store: cases, messages, accounts, settings, audit book. data/lc.db. Knowledge never lives here."""
from .config import *
from .config import _secret_file  # noqa: F401


# ---------------------------------------------------------------- domains, statuses
# (domain, default autonomy) — 0 Automat · 1 Cu aprobare · 2 Preia consultantul
DOMAINS = [("TVA", 0), ("e-Factura", 0), ("Declarații", 0), ("Impozit pe venit", 0), ("Salarii", 0),
           ("Impozit pe profit", 0), ("Dividende", 1), ("Microîntreprinderi", 1), ("Regim special", 1),
           ("Juridic", 1), ("Control fiscal", 2), ("Altele", 1)]
COUNTRY = "MD"     # scope: Republic of Moldova only (PDF §1; his order 2026-11-06). Old cases keep their stored country.
DOMAIN_NAMES = [d for d, _ in DOMAINS]
LOCKED = {"Control fiscal": 2}     # brief §3: sensitive cases go to a human
CASE_TYPES = {"document": "Juridic", "consultatie": "Altele", "declaratie": "Declarații", "efactura": "e-Factura"}   # type → default domain
STATUSES = ["nou", "ai", "review", "sens", "taken", "rejected", "validated", "delivered"]
OPEN_STATUSES = ("nou", "review", "sens", "taken", "rejected")   # waiting for the consultant
SENSITIVE = re.compile(
    r"control(ul)? fiscal|inspec[tț]i|verificare fiscal|contesta|executar|executor|sechest|poprire|instan[tț]|"
    r"judec|penal|amend[aă] mare|decizie de impunere|titlu executoriu|soma[tț]i|dosar|"
    r"tax audit|court|lawsuit|bailiff|enforcement|criminal", re.I)
CASE_ID = re.compile(r"^LC-\d{4}-\d{4}$")
TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")
EMAIL_RE = re.compile(r"^[^@\s\"<>,;]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$")
CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean(s, n):
    """Text from the client: string, control characters removed, trimmed, capped."""
    return CTRL.sub("", s if isinstance(s, str) else "").strip()[:n]


# ---------------------------------------------------------------- database
# One connection, one re-entrant lock. Every compound read-modify-write runs inside tx(),
# so two threads cannot interleave on the same case. WAL keeps reads cheap.
# Schema changes are numbered migrations; PRAGMA user_version holds the last one applied.
def _cols(c, table):
    return {r[1] for r in c.execute(f"PRAGMA table_info({table})")}


def _add_cols(c, table, cols):
    have = _cols(c, table)
    for name, decl in cols:
        if name not in have:
            c.execute(f"ALTER TABLE {table} ADD COLUMN {name} {decl}")


def _m1(c):
    """The MVP tables (idempotent: databases made before versioning already have them)."""
    for s in """
    CREATE TABLE IF NOT EXISTS cases(
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT, domain TEXT, title TEXT, question TEXT,
      ai TEXT DEFAULT '', answer TEXT DEFAULT '', corrected INTEGER DEFAULT 0, status TEXT,
      contact TEXT DEFAULT '', paid INTEGER DEFAULT 0, sensitive INTEGER DEFAULT 0,
      country TEXT DEFAULT '', client TEXT DEFAULT '', sources TEXT DEFAULT '[]',
      history TEXT DEFAULT '[]', created INTEGER, updated INTEGER);
    CREATE INDEX IF NOT EXISTS cases_owner ON cases(owner);
    CREATE INDEX IF NOT EXISTS cases_updated ON cases(updated);
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS audit(n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, action TEXT, target TEXT, detail TEXT);
    CREATE TABLE IF NOT EXISTS usage(day TEXT PRIMARY KEY, calls INTEGER DEFAULT 0, input INTEGER DEFAULT 0,
      cache_write INTEGER DEFAULT 0, cache_read INTEGER DEFAULT 0, output INTEGER DEFAULT 0,
      refusals INTEGER DEFAULT 0, fallbacks INTEGER DEFAULT 0, errors INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS ask_req(owner TEXT NOT NULL, rid TEXT NOT NULL, at INTEGER, resp TEXT,
      PRIMARY KEY(owner, rid))""".split(";"):
        c.execute(s)
    _add_cols(c, "cases", [("validated_at", "INTEGER")])


def _m2(c):
    """Offers and linked service cases, reminders, accounts, sessions, login codes, offer counts."""
    _add_cols(c, "cases", [("offer", "TEXT DEFAULT ''"), ("accepted_offer", "TEXT"), ("parent", "TEXT DEFAULT ''"),
                           ("payment", "TEXT DEFAULT ''"), ("deadline", "TEXT DEFAULT ''"),
                           ("remind_at", "TEXT DEFAULT ''"), ("remind_sent", "INTEGER DEFAULT 0")])
    for s in """
    CREATE INDEX IF NOT EXISTS cases_parent ON cases(parent);
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, created INTEGER, last_login INTEGER);
    CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY, kind TEXT NOT NULL, account TEXT, created INTEGER, expires INTEGER);
    CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account);
    CREATE TABLE IF NOT EXISTS otp(email_h TEXT PRIMARY KEY, code_h TEXT, sent INTEGER, expires INTEGER, tries INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS offer_stats(day TEXT, item TEXT, shown INTEGER DEFAULT 0, accepted INTEGER DEFAULT 0,
      PRIMARY KEY(day, item))""".split(";"):
        c.execute(s)


def _m3(c):
    """Consultation thread: messages between the client and the consultant. Old offer/reminder columns stay, unused."""
    for s in """
    CREATE TABLE IF NOT EXISTS messages(n INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, author TEXT NOT NULL,
      text TEXT NOT NULL, at INTEGER);
    CREATE INDEX IF NOT EXISTS messages_case ON messages(case_id)""".split(";"):
        c.execute(s)


def _m4(c):
    """The consultant's note on a client (PDF §4). Client data: stays here, never in the knowledge base."""
    c.execute("CREATE TABLE IF NOT EXISTS client_notes(owner TEXT PRIMARY KEY, note TEXT NOT NULL, updated INTEGER)")


MIGRATIONS = [_m1, _m2, _m3, _m4]
SCHEMA_VERSION = len(MIGRATIONS)


def migrate(conn):
    """Apply the missing migrations, each in its own transaction. Returns the schema version."""
    v = conn.execute("PRAGMA user_version").fetchone()[0]
    if v > SCHEMA_VERSION:
        raise RuntimeError(f"database schema v{v} is newer than this server (v{SCHEMA_VERSION})")
    for i in range(v, SCHEMA_VERSION):
        conn.execute("BEGIN IMMEDIATE")
        try:
            MIGRATIONS[i](conn)
            conn.execute(f"PRAGMA user_version={i + 1}")
        except BaseException:
            conn.execute("ROLLBACK")
            raise
        conn.execute("COMMIT")
        log("migrate", version=i + 1)
    return SCHEMA_VERSION


db = sqlite3.connect(DATA / "lc.db", check_same_thread=False, isolation_level=None)
db.row_factory = sqlite3.Row
lock = threading.RLock()
with lock:
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA busy_timeout=5000")
    migrate(db)


@contextmanager
def tx():
    with lock:
        db.execute("BEGIN IMMEDIATE")
        try:
            yield db
        except BaseException:
            db.execute("ROLLBACK")
            raise
        db.execute("COMMIT")


def q(sql, args=()):
    with lock:
        return db.execute(sql, args).fetchall()


def setting(key, default):
    r = q("SELECT value FROM settings WHERE key=?", (key,))
    return json.loads(r[0]["value"]) if r else default


def _put(c, key, value):
    c.execute("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
              (key, json.dumps(value, ensure_ascii=False)))


def set_setting(key, value):
    with tx() as c:
        _put(c, key, value)


def audit(action, target="", detail=""):
    """Admin actions. target = case id / domain / kb id; detail = enum values only, never client text."""
    with tx() as c:
        c.execute("INSERT INTO audit(at,action,target,detail) VALUES(?,?,?,?)", (now_ms(), action, target, detail[:200]))


def autonomy():
    saved = setting("auto", {})
    out = {d: int(saved.get(d, lvl)) for d, lvl in DOMAINS}
    out.update(LOCKED)
    return out


LEGACY = ("offer", "accepted_offer", "parent", "payment", "deadline", "remind_at", "remind_sent")   # old columns, never sent


def row_out(r):
    c = dict(r)
    for k in ("history", "sources"):
        c[k] = json.loads(c[k] or "[]")
    for k in ("corrected", "paid", "sensitive"):
        c[k] = bool(c.get(k))
    for k in LEGACY:
        c.pop(k, None)
    c["messages"] = case_messages(c["id"]) if c.get("kind") == "consultatie" else []
    c["registered"] = c.pop("owner", "").startswith("a:")   # the case belongs to an e-mail account
    return c


def owner_view(c):
    """The client never sees an AI draft or a consultant answer before it is released."""
    done = c["status"] in ("validated", "delivered")
    released = any(h.get("status") == "ai" for h in c["history"]) if c["kind"] == "question" else done
    if not released:
        c["ai"] = ""
        c["sources"] = []
    if not done:
        c["answer"] = ""
    return c


def case_messages(cid):
    return [dict(r) for r in q("SELECT author, text, at FROM messages WHERE case_id=? ORDER BY n", (cid,))]


def add_message(cid, author, text):
    """author: client | consultant. Kept with the case, in the client store."""
    with tx() as c:
        c.execute("INSERT INTO messages(case_id,author,text,at) VALUES(?,?,?,?)", (cid, author, text, now_ms()))


def get_case(cid):
    r = q("SELECT * FROM cases WHERE id=?", (cid,))
    return r[0] if r else None


CASE_COLS = {"kind", "domain", "title", "question", "ai", "answer", "corrected", "status", "contact", "paid",
             "sensitive", "country", "client", "sources", "validated_at"}


def _enc(patch):
    """Python values → column values."""
    if "sources" in patch and not isinstance(patch["sources"], str):
        patch["sources"] = json.dumps(patch["sources"], ensure_ascii=False)
    for k in ("corrected", "paid", "sensitive"):
        if k in patch:
            patch[k] = int(bool(patch[k]))
    return patch


def create_case(owner, **f):
    t = now_ms()
    st = f.pop("status", "nou")
    hist = [{"status": st, "at": t, "note": f.pop("note", "")}]
    with tx() as c:
        r = c.execute("SELECT value FROM settings WHERE key='seq'").fetchone()
        seq = json.loads(r["value"]) if r else 100
        d = datetime.now()
        while True:   # never reuse a live id, even after the 4-digit counter wraps
            seq += 1
            cid = f"LC-{d.year % 100:02d}{d.month:02d}-{seq % 10000:04d}"
            if not c.execute("SELECT 1 FROM cases WHERE id=?", (cid,)).fetchone():
                break
        _put(c, "seq", seq)
        row = dict(kind="question", domain="Altele", title="", question="", ai="", answer="", corrected=0, contact="",
                   paid=0, sensitive=0, country="", client="", sources=[])
        row.update({k: v for k, v in f.items() if k in CASE_COLS})
        row.update(id=cid, owner=owner, status=st, title=row["title"][:120], question=row["question"][:20000],
                   contact=row["contact"][:120], history=json.dumps(hist, ensure_ascii=False), created=t, updated=t)
        row = _enc(row)
        c.execute(f"INSERT INTO cases({','.join(row)}) VALUES({','.join('?' * len(row))})", list(row.values()))
    return get_case(cid)


def update_case(cid, patch, note="", fn=None):
    """Atomic. fn(row) -> extra patch, computed under the same lock (e.g. append to question)."""
    with tx() as c:
        r = c.execute("SELECT * FROM cases WHERE id=?", (cid,)).fetchone()
        if not r:
            return None
        patch = dict(patch, **(fn(r) if fn else {}))
        assert set(patch) <= CASE_COLS
        hist = json.loads(r["history"])
        t = now_ms()
        if patch.get("status") == "validated" and r["status"] != "validated":
            patch["validated_at"] = t
        if ("status" in patch and patch["status"] != r["status"]) or note:
            hist.append({"status": patch.get("status", r["status"]), "at": t, "note": note})
        patch = _enc(patch)
        patch.update(history=json.dumps(hist[-200:], ensure_ascii=False), updated=t)
        c.execute(f"UPDATE cases SET {','.join(k + '=?' for k in patch)} WHERE id=?", [*patch.values(), cid])
    return get_case(cid)


def erase_owner(c, owner):
    """Inside tx(): an owner's cases and their threads."""
    c.execute("DELETE FROM messages WHERE case_id IN (SELECT id FROM cases WHERE owner=?)", (owner,))
    c.execute("DELETE FROM client_notes WHERE owner=?", (owner,))
    return c.execute("DELETE FROM cases WHERE owner=?", (owner,)).rowcount


def purge_expired():
    """Retention: cases untouched for RETENTION_DAYS, accounts with no cases left, old audit rows, dead sessions and codes."""
    t = now_ms()
    n = a = 0
    with tx() as c:
        if RETENTION_DAYS > 0:
            cut = t - RETENTION_DAYS * 86_400_000
            n = c.execute("DELETE FROM cases WHERE updated < ?", (cut,)).rowcount
            gone = [r[0] for r in c.execute("SELECT id FROM accounts WHERE last_login < ? AND NOT EXISTS "
                                            "(SELECT 1 FROM cases WHERE owner = 'a:' || accounts.id)", (cut,))]
            for aid in gone:
                c.execute("DELETE FROM sessions WHERE account=?", (aid,))
                c.execute("DELETE FROM accounts WHERE id=?", (aid,))
        if AUDIT_DAYS > 0:
            a = c.execute("DELETE FROM audit WHERE at < ?", (t - AUDIT_DAYS * 86_400_000,)).rowcount
        c.execute("DELETE FROM ask_req WHERE at < ?", (t - REQ_TTL * 1000,))
        c.execute("DELETE FROM sessions WHERE expires < ?", (t,))
        c.execute("DELETE FROM otp WHERE expires < ?", (t,))
        old = datetime.fromtimestamp(t / 1000 - 400 * 86400, timezone.utc).date().isoformat()
        c.execute("DELETE FROM usage WHERE day < ?", (old,))
        c.execute("DELETE FROM messages WHERE case_id NOT IN (SELECT id FROM cases)")
        c.execute("DELETE FROM client_notes WHERE owner NOT IN (SELECT owner FROM cases)")
    if n or a:
        log("retention", cases=n, audit=a)
    return n
