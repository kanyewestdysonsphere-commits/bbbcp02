# LegalConsult.md — server (MVP v2)

One Python process: the site, the cases database, the AI. Stdlib + `anthropic`.

    cd ~/Desktop/legalconsult/server
    cp .env.example .env        # put ANTHROPIC_API_KEY in it
    .venv/bin/python server.py  # → http://127.0.0.1:8421

- **AI:** Claude (`claude-opus-5-5`, effort high), streamed server-side, structured JSON, sources only from `kb/fiscal.json`. Refusal fallback on (`fallbacks: "default"`). Refusal → consultant. Truncated / failed / over budget → knowledge-base answer. Without a key → knowledge-base mode.
- **Cost guard:** `LC_DAILY_TOKENS` per UTC day. Usage (cache reads included) in `GET /api/admin/usage` and in the log, counts only.
- **Cases:** `data/lc.db` (SQLite, WAL, one lock). Clients are an anonymous browser token. Client data never enters the KB.
- **Privacy:** `GET /api/me/export`, `POST /api/me/erase {"confirm":true}`. Retention `LC_RETENTION_DAYS` (default 365). Logs: JSON lines, no IPs, no tokens, no client text.
- **Admin:** `admin.html`, key in `data/admin_key` (not printed). 5 wrong keys from one IP → 15 min lock. Every admin action in `GET /api/admin/audit` (ids and enums, no client text).
- **Autonomy:** per domain, 0 Automat · 1 Cu aprobare · 2 Preia consultantul. Control fiscal is locked at 2.
- **KB:** every entry `verified:false` until the consultant presses *Confirm*. Confirmations live in the database, not in the file; editing an entry's text voids its confirmation.
- **Security:** same-origin POST only (Origin / Sec-Fetch-Site / Referer), JSON content-type, 64 KB bodies, per-IP and per-token rate limits (hashed, memory), Host allow-list (DNS rebinding), CSP and the usual headers, no directory listings, no dotfiles, no stack traces.
- **Tests:** `.venv/bin/python -m unittest discover -s tests -v` (KB mode, fixture KB, temp DB).
- **Evals:** `.venv/bin/python evals/run.py` (AI mode when a key exists; `--kb` to force KB mode).
- Static hosting (GitHub Pages) still works: without the server the site falls back to the scripted demo.

Online settings (`LC_HOSTS`, `LC_ORIGINS`, `LC_TRUST_PROXY`, `LC_HSTS`): see `.env.example` and `../ARCHITECTURE.md`.
