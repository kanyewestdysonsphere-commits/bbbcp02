#!/usr/bin/env python3
"""LegalConsult.md — server entry. The rooms are in lc/: config, store, kb, agent, mail, auth, health, web.

One process: serves ../site, keeps cases and accounts in SQLite (data/lc.db), keeps the knowledge
apart (kb/fiscal.json read-only + data/kb.db, written only by the consultant), answers with Claude.

Run:  .venv/bin/python server.py          → http://127.0.0.1:8421
      .venv/bin/python server.py totp-secret   → prints a fresh LC_ADMIN_TOTP secret
Without ANTHROPIC_API_KEY the assistant runs in knowledge-base mode (no AI, exact KB text).
Every setting is an env var (or a line in server/.env); see .env.example. LC_ENV=prod turns on
the production defaults and refuses to start on a config that is not safe online.

Logs: one JSON line per event, counts only. No IPs, no tokens, no e-mail addresses, no client text.
"""
from lc import agent, config as C, kb as K, mail
from lc.agent import *
from lc.auth import *
from lc.config import *
from lc.health import check_config, health_checks
from lc.kb import *
from lc.mail import mailer
from lc.store import *
from lc.web import Handler, _active


def maintenance_loop(stop):
    while not stop.is_set():
        for fn in (purge_expired,):
            try:
                fn()
            except Exception as e:
                log("error", type=type(e).__name__, route=fn.__name__)
        stop.wait(3600)


def make_server(host=HOST, port=PORT):
    srv = ThreadingHTTPServer((host, port), Handler)
    srv.daemon_threads = True
    return srv


def serve():
    os.umask(0o077)   # lc.db, WAL, outbox and secrets are created owner-only
    errs, warns = check_config()
    for w in warns:
        print("warning: " + w, file=sys.stderr)
    if errs:
        for e in errs:
            print("config error: " + e, file=sys.stderr)
        print(f"{len(errs)} config error(s); the server did not start. See .env.example.", file=sys.stderr)
        sys.exit(2)
    srv = make_server()
    stop = threading.Event()

    def on_signal(signum, frame):   # stop accepting, let open requests finish, then close the database cleanly
        if not stop.is_set():
            stop.set()
            log("shutdown", signal=signal.Signals(signum).name)
            threading.Thread(target=srv.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, on_signal)
    signal.signal(signal.SIGINT, on_signal)
    print(f"LegalConsult.md → http://{HOST}:{PORT}  (env {ENV}, schema v{SCHEMA_VERSION})")
    print(f"AI: {'on · ' + MODEL + ' · effort ' + EFFORT + f' · budget {DAILY_TOKENS} tokens/day' if ai_enabled() else 'off (knowledge-base mode) — set ANTHROPIC_API_KEY in server/.env'}")
    print("Admin key: " + ("from LC_ADMIN_KEY" if E("LC_ADMIN_KEY") else "in LC_DATA/admin_key") + (" + TOTP" if C.ADMIN_TOTP else "") +
          f" · mail: {'SMTP ' + SMTP_HOST if SMTP_HOST else 'data/outbox/ (dev)'}")
    print(f"Retention: {RETENTION_DAYS or 'off'} days · hosts: {', '.join(sorted(ALLOWED_HOSTS)) if ALLOWED_HOSTS else 'any'}", flush=True)
    threading.Thread(target=maintenance_loop, args=(stop,), daemon=True).start()
    srv.serve_forever()
    srv.server_close()
    end = time.monotonic() + DRAIN
    while _active[0] and time.monotonic() < end:
        time.sleep(0.1)
    with lock:
        db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        db.close()
    log("stopped", open_requests=_active[0])


if __name__ == "__main__":
    if sys.argv[1:] == ["totp-secret"]:
        s = base64.b32encode(secrets.token_bytes(20)).decode()
        print(f"LC_ADMIN_TOTP={s}\notpauth://totp/LegalConsult.md:consultant?secret={s}&issuer=LegalConsult.md")
        sys.exit(0)
    serve()
