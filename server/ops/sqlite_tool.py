#!/usr/bin/env python3
"""SQLite helper for the ops scripts. Stdlib only; run with `python3 -I`.

  snapshot SRC DST   consistent copy of a live WAL database (online backup API),
                     integrity-checked, converted to a single self-contained file.
  verify FILE        integrity check + expected tables. Prints one JSON line.
  check FILE         integrity check only, for kb.db. Prints one JSON line.

Output is counts only, never row contents.
"""
import json
import os
import sqlite3
import sys

TABLES = {"cases", "settings", "audit", "usage"}   # core tables every schema version has


def stats(con):
    names = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    out = {"schema": con.execute("PRAGMA user_version").fetchone()[0], "tables": len(names),
           "missing": sorted(TABLES - names)}
    if "cases" in names:
        out["cases"] = con.execute("SELECT count(*) FROM cases").fetchone()[0]
    return out


def check(con):
    r = con.execute("PRAGMA integrity_check").fetchone()[0]
    if r != "ok":
        raise SystemExit(json.dumps({"ok": False, "integrity": r[:200]}))


def snapshot(src, dst):
    if not os.path.exists(src):
        raise SystemExit(json.dumps({"ok": False, "error": "source missing"}))
    if os.path.exists(dst):
        os.remove(dst)
    s = sqlite3.connect(src, timeout=30)
    s.execute("PRAGMA busy_timeout=30000")
    d = sqlite3.connect(dst)
    s.backup(d)                       # one step; WAL readers do not block the app's writers
    s.close()
    d.execute("PRAGMA journal_mode=DELETE")   # restored file needs no -wal/-shm
    check(d)
    out = {"ok": True, **stats(d), "bytes": os.path.getsize(dst)}
    d.close()
    print(json.dumps(out))


def integrity(path):
    if not os.path.exists(path):
        raise SystemExit(json.dumps({"ok": False, "error": "file missing"}))
    con = sqlite3.connect(f"file:{path}?mode=ro&immutable=1", uri=True)
    check(con)
    con.close()
    print(json.dumps({"ok": True, "bytes": os.path.getsize(path)}))


def verify(path):
    if not os.path.exists(path):
        raise SystemExit(json.dumps({"ok": False, "error": "file missing"}))
    con = sqlite3.connect(f"file:{path}?mode=ro&immutable=1", uri=True)
    check(con)
    out = stats(con)
    con.close()
    out["ok"] = not out["missing"]
    print(json.dumps(out))
    if not out["ok"]:
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "snapshot":
        snapshot(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 3 and sys.argv[1] == "verify":
        verify(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == "check":
        integrity(sys.argv[2])
    else:
        raise SystemExit(__doc__)
