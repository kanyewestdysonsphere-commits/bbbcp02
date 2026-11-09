# LegalConsult.md — server

One Python process: the site, the cases database, accounts, mail, the AI. Stdlib + `anthropic`.

    cd ~/Desktop/legalconsult/server
    cp .env.example .env        # put ANTHROPIC_API_KEY in it
    .venv/bin/python server.py  # → http://127.0.0.1:8421

Bad settings stop the start with one `config error:` line each (exit code 2). `LC_ENV=prod` turns on HSTS, Secure cookies and Cloudflare client IPs, and requires `LC_HOSTS`, https `LC_ORIGINS`, `LC_PUBLIC_URL` and SMTP. SIGTERM/SIGINT: stop accepting, finish open requests (`LC_DRAIN`, 20 s), checkpoint the database, exit.

- **AI:** Claude (`claude-opus-5-5`, effort high), streamed server-side, structured JSON, sources only from `kb/fiscal.json`, offers only from `catalog.json`. Refusal fallback on (`fallbacks: "default"`). Refusal → consultant. Truncated / failed / over budget → knowledge-base answer. Without a key → knowledge-base mode.
- **Business frame (BRAND §3b):** the first answer is free and complete; only human acts are paid, at fixed prices from `catalog.json` (the owner edits it; `"price": null, "price_label": "[—]"` until set). One offer at most per reply; none on sensitive cases; only the consultation on referrals. Accepting creates a service request, never a payment.
- **Cost guard:** `LC_DAILY_TOKENS` per UTC day. Usage (cache reads included) and offer counts in `GET /api/admin/usage`, counts only.
- **Cases:** `data/lc.db` (SQLite, WAL, one lock, numbered migrations in `PRAGMA user_version`). Owner = an e-mail account if logged in, else the anonymous browser token. Client data never enters the KB.
- **Accounts (optional):** e-mail + 6-digit code. Codes hashed, 10 min, 5 tries, rate-limited. Cookie `lc_sid` (HttpOnly, SameSite=Lax, Secure with `LC_HSTS=1`). Login moves the browser token's cases into the account.
- **Mail:** SMTP by env (`LC_SMTP_*`); without SMTP every mail is written to `data/outbox/`. Plain text, Romanian, no tracking. Events: login code, case validated, service request received, reminder due.
- **Privacy:** `GET /api/me/export`, `POST /api/me/erase {"confirm":true}` (also deletes the account). Retention `LC_RETENTION_DAYS` (default 365). Logs: JSON lines, no IPs, no tokens, no addresses, no client text.
- **Admin:** `admin.html`, key in `data/admin_key` (not printed). Optional TOTP: `LC_ADMIN_TOTP` (make one with `server.py totp-secret`); then the header key alone is refused and `POST /api/admin/login` gives a 12 h cookie. 5 wrong keys/codes from one IP → 15 min lock. Every admin action in `GET /api/admin/audit` (ids and enums, no client text).
- **Autonomy:** per domain, 0 Automat · 1 Cu aprobare · 2 Preia consultantul. Control fiscal is locked at 2.
- **KB:** every entry `verified:false` until the consultant presses *Confirm*. Confirmations live in the database, not in the file; editing an entry's text voids its confirmation.
- **Security:** same-origin POST only (Origin / Sec-Fetch-Site / Referer), JSON content-type, 64 KB bodies, per-IP and per-token rate limits (hashed, memory), Host allow-list (DNS rebinding), CSP and the usual headers, no directory listings, no dotfiles, no stack traces.
- **Tests:** `.venv/bin/python -m unittest discover -s tests -v` (KB mode + fake AI client, fixture KB, temp DB and catalogue copy).
- **Evals:** `.venv/bin/python evals/run.py` (AI mode when a key exists; `--kb` to force KB mode).
- Static hosting still works: without the server the site falls back to the scripted demo.

## API

All POSTs: JSON body, same origin. Clients identify with header `X-LC-Token` (anonymous) or the `lc_sid` cookie (account; wins over the token).

| | route | body / answer |
|---|---|---|
| GET | `/api/health` | `{ok, ai, model}`; `?deep=1` adds `checks:{db, kb, catalog, disk, mail}`, 503 when one fails |
| GET | `/api/kb` | knowledge base, public fields |
| GET | `/api/catalog` | `{currency_md:"MDL", currency_ro:"RON", items:[{id, title, country:"MD"\|"RO"\|"MD+RO", for:"firma"\|"persoana"\|"ambele", price_label, price:null\|number, what_you_get, free}]}` |
| POST | `/api/ask` | `{messages, country, client, caseId?, requestId?}` → `{reply, case, mode}`. `reply` as before plus `next_action` (one sentence), `deadline` (KB or user text, else ""), `offer` (`null` or `{catalog_id, title, price_label, why}`), `free: true` |
| GET | `/api/cases` | own cases (admin: all + rules, auto, domains). Each case also has `offer`, `accepted_offer` (catalog id or null), `parent` (case id or null), `payment` ("" or `"after_confirmation"`), `deadline`, `remind_at`, `remind_sent`, `registered` |
| POST | `/api/cases` | service request `{title, question, contact?, country?, client?, domain?}` |
| POST | `/api/cases/<id>` | `{patch, note}` — client: `status:"review"` from `ai`; admin: status, answer, corrected, paid |
| POST | `/api/cases/<id>/accept` | `{catalog_id}`, owner only → `{case, service}`; `service` = new document case, `parent` = `<id>`, `paid:false`, `payment:"after_confirmation"`, status nou → ai → review. Same id again → same service (`replay:true`); another id → 409 |
| POST | `/api/cases/<id>/reminder` | `{date:"YYYY-MM-DD"\|null}`, owner only, today … +2 years |
| GET | `/api/me/reminders` | `{today, email, reminders:[{case_id, title, date, deadline, due, sent}]}` |
| GET | `/api/me` | `{account:null\|{email, since}, anonymous, login:true}` |
| GET | `/api/me/export` · POST `/api/me/erase` | `{confirm:true}` |
| POST | `/api/auth/start` | `{email}` → `{ok, expires_in:600}` (429 within 60 s of the last code) |
| POST | `/api/auth/verify` | `{email, code}` → `{account:{email}, merged}` + cookie; 400 wrong/expired |
| POST | `/api/auth/logout` | `{}` |
| GET | `/api/admin/check` | `{ok}`; `{ok:false, totp:true}` when the key is right but TOTP is required |
| POST | `/api/admin/login` · `/api/admin/logout` | `{key, code?}` → admin cookie |
| GET | `/api/admin/audit` · `/api/admin/usage` | usage now includes `offers:{days, items:{id:{shown, accepted}}}` |
| GET/POST | `/api/admin/catalog` | GET: catalogue + load errors + stats. POST `{id, price, price_label?}` or `{items:[…]}`; validated, written atomically; a number without a label gets "300 MDL"/"300 RON" (MD+RO items need a label) |
| POST | `/api/admin/rules` · `/api/admin/auto` · `/api/admin/kb/verify` | as before |

Online settings (`LC_ENV`, `LC_HOSTS`, `LC_ORIGINS`, `LC_PUBLIC_URL`, `LC_TRUST_PROXY`, `LC_HSTS`, `LC_SMTP_*`, `LC_ADMIN_TOTP`): see `.env.example` and `../ARCHITECTURE.md`. Background: `../03_docs/BACKEND_REDESIGN.md`.
