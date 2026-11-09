"""Client records for the owner (PDF §4: „gestionarea clienților”): the cases of one owner, gathered, plus the consultant's note.

Client data only. Nothing here touches the knowledge base. The id is a keyed hash: tokens never reach the admin page.
"""
from .auth import account_email, mac
from .store import OPEN_STATUSES, clean, q, tx

NOTE_MAX = 4000


def client_id(owner):
    return mac("client:" + owner)[:16]


def _record(owner, r):
    contact = q("SELECT contact FROM cases WHERE owner=? AND contact<>'' ORDER BY updated DESC LIMIT 1", (owner,))
    note = q("SELECT note FROM client_notes WHERE owner=?", (owner,))
    return {"id": client_id(owner), "email": account_email(owner) or "", "contact": contact[0]["contact"] if contact else "",
            "registered": owner.startswith("a:"), "cases": r["n"], "open": r["open"], "paid": r["paid"],
            "first": r["first"], "last": r["last"], "note": note[0]["note"] if note else ""}


def _rows():
    marks = ",".join("?" * len(OPEN_STATUSES))
    return q(f"""SELECT owner, count(*) n, sum(status IN ({marks})) open, sum(paid) paid, min(created) first, max(updated) last
                 FROM cases GROUP BY owner ORDER BY last DESC""", OPEN_STATUSES)


def clients():
    return [_record(r["owner"], r) for r in _rows()]


def _owner_of(cid):
    return next(((r["owner"], r) for r in _rows() if client_id(r["owner"]) == cid), None)


def client(cid):
    """One record with its cases, or None."""
    found = _owner_of(cid) if isinstance(cid, str) else None
    if not found:
        return None
    owner, r = found
    cases = q("SELECT id, kind, domain, title, status, paid, created, updated FROM cases WHERE owner=? ORDER BY updated DESC", (owner,))
    return _record(owner, r) | {"list": [dict(c) | {"paid": bool(c["paid"])} for c in cases]}


def set_note(cid, note):
    """False for an unknown client. An empty note removes the row."""
    found = _owner_of(cid) if isinstance(cid, str) else None
    if not found:
        return False
    text = clean(note, NOTE_MAX)
    with tx() as c:
        if text:
            c.execute("INSERT INTO client_notes(owner,note,updated) VALUES(?,?,strftime('%s','now')*1000) "
                      "ON CONFLICT(owner) DO UPDATE SET note=excluded.note, updated=excluded.updated", (found[0], text))
        else:
            c.execute("DELETE FROM client_notes WHERE owner=?", (found[0],))
    return True
