# LegalConsult.md — server

One Python process: the site, the cases database, accounts, mail, the AI. Stdlib + `anthropic`.
Built to the PDF (`Concept New LegalConsult.md.pdf`, §1–§6). `server.py` is the entry; the rooms are in `lc/`:
`config` settings · `store` client data · `kb` knowledge · `agent` prompts, Claude, routing, drafts · `mail` · `auth` accounts, TOTP, rate limits · `health` · `web` HTTP.

    cd ~/Desktop/legalconsult/server
    cp .env.example .env        # put ANTHROPIC_API_KEY in it
    .venv/bin/python server.py  # → http://127.0.0.1:8421

Bad settings stop the start with one `config error:` line each (exit code 2). `LC_ENV=prod` turns on HSTS, Secure cookies and Cloudflare client IPs, and requires `LC_HOSTS`, https `LC_ORIGINS`, `LC_PUBLIC_URL` and SMTP. SIGTERM/SIGINT: stop accepting, finish open requests (`LC_DRAIN`, 20 s), checkpoint the database, exit.

- **AI:** Claude (`claude-opus-5-5`, effort high), streamed server-side, structured JSON, sources only from the knowledge base. Refusal → consultant. Truncated / failed / over budget → knowledge-base answer. Without a key → knowledge-base mode.
- **Owner policy (brief §3, §4):** competence, limits, style and domains handed to the consultant are set in `POST /api/admin/policy`, not in code. The fixed prompt holds only the output format, the sources rule and the sensitive-case rule.
- **Requests:** `POST /api/cases` with `type`. `document`: the agent writes a real draft, labelled „Generat de AI · nevalidat”, held for review, shown to the client only after validation; no templates ship with the code, it follows the owner's *Modele de acte*. Without AI nothing is drafted and the case history says so. `declaratie`, `efactura`: the agent lists what the consultant needs. `consultatie`: no AI, it opens a thread with the consultant. Sensitive text and domains at *Preia consultantul* get no AI work.
- **Payment: not built.** No gateway exists until there is a company and a merchant contract. `paid` is a flag the consultant sets by hand; `payments_online: false` in the admin case list says so.
- **Cost guard:** `LC_DAILY_TOKENS` per UTC day. Usage (cache reads included) in `GET /api/admin/usage`, counts only.
- **Cases:** `data/lc.db` (SQLite, WAL, one lock, numbered migrations in `PRAGMA user_version`). Owner = an e-mail account if logged in, else the anonymous browser token. Client data never enters the KB.
- **Accounts (optional):** e-mail + 6-digit code. Codes hashed, 10 min, 5 tries, rate-limited. Cookie `lc_sid` (HttpOnly, SameSite=Lax, Secure with `LC_HSTS=1`). Login moves the browser token's cases into the account.
- **Mail:** SMTP by env (`LC_SMTP_*`); without SMTP every mail is written to `data/outbox/`. Plain text, Romanian, no tracking. Events: login code, case validated, new consultant message (no message text in the mail).
- **Privacy:** `GET /api/me/export`, `POST /api/me/erase {"confirm":true}` (also deletes the account). Retention `LC_RETENTION_DAYS` (default 365). Logs: JSON lines, no IPs, no tokens, no addresses, no client text.
- **Admin:** `admin.html`, key in `data/admin_key` (not printed). Optional TOTP: `LC_ADMIN_TOTP` (make one with `server.py totp-secret`); then the header key alone is refused and `POST /api/admin/login` gives a 12 h cookie. 5 wrong keys/codes from one IP → 15 min lock. Every admin action in `GET /api/admin/audit` (ids and enums, no client text).
- **Autonomy:** per domain, 0 Automat · 1 Cu aprobare · 2 Preia consultantul. Control fiscal is locked at 2.
- **KB (brief §3, §4, §5):** two sources, apart from client data: `kb/fiscal.json` (read-only, never written) and `data/kb.db` (the owner's documents). Categories: legislație, jurisprudență, modele de acte, opinii juridice, documente de referință, instrucțiuni. Edits of a file entry are overlays, deletes are tombstones. Texts up to 2,000 characters go in the cached prompt; longer ones are searched per question and the best fragments go in the last turn. *Instrucțiuni* go to the agent, never cited as sources. An entry counts as verified only after the consultant's *Confirm*; editing voids it. `GET /api/admin/kb` gives each entry `reviewed_at` and `stale` (neverificat, text schimbat, verificare expirată); expiry applies only if the owner sets `kb_review_days`. Upload takes plain text (the page reads the file and posts the text, up to 1 MB); PDF and Word are not parsed.
- **Security:** same-origin POST only (Origin / Sec-Fetch-Site / Referer), JSON content-type, 64 KB bodies, per-IP and per-token rate limits (hashed, memory), Host allow-list (DNS rebinding), CSP and the usual headers, no directory listings, no dotfiles, no stack traces.
- **Tests:** `.venv/bin/python -m unittest discover -s tests -v` (KB mode + fake AI client, fixture KB, temp DB).
- **Evals:** `.venv/bin/python evals/run.py` (AI mode when a key exists; `--kb` to force KB mode).
- Static hosting still works: without the server the site falls back to the scripted demo.

## API

All POSTs: JSON body, same origin. Clients identify with header `X-LC-Token` (anonymous) or the `lc_sid` cookie (account; wins over the token).

| | route | body / answer |
|---|---|---|
| GET | `/api/health` | `{ok, ai, model}`; `?deep=1` adds `checks:{db, kb, disk, mail}`, 503 when one fails |
| POST | `/api/ask` | `{messages, country, client, caseId?, requestId?}` → `{reply, case, mode}`. `reply`: `kind, title, domain, country, short, steps, sources, question, options, note, sensitive, next_action, deadline` (KB or user text, else ""), `visible` |
| GET | `/api/cases` | own cases (admin: all + rules, auto, domains, `payments_online:false`). Each case: `kind` (`question` or a request type), `messages:[{author:"client"\|"consultant", text, at}]` on consultations, `registered` |
| POST | `/api/cases` | `{type:"document"\|"consultatie"\|"declaratie"\|"efactura", title, question, contact?, country?, client?, domain?}`; no `type` = document |
| POST | `/api/cases/<id>` | `{patch, note}` — client: `status:"review"` from `ai`; admin: status, answer, corrected, paid |
| POST | `/api/cases/<id>/messages` | `{text}`, owner or admin, consultations only; 409 once delivered or rejected |
| GET | `/api/me` | `{account:null\|{email, since}, anonymous, login:true}` |
| GET | `/api/me/export` · POST `/api/me/erase` | `{confirm:true}` |
| POST | `/api/auth/start` | `{email}` → `{ok, expires_in:600}` (429 within 60 s of the last code) |
| POST | `/api/auth/verify` | `{email, code}` → `{account:{email}, merged}` + cookie; 400 wrong/expired |
| POST | `/api/auth/logout` | `{}` |
| GET | `/api/admin/check` | `{ok}`; `{ok:false, totp:true}` when the key is right but TOTP is required |
| POST | `/api/admin/login` · `/api/admin/logout` | `{key, code?}` → admin cookie |
| GET | `/api/admin/audit` · `/api/admin/usage` | |
| GET | `/api/admin/kb` | `{version, categories, domains, entries:[{id, category, country, domain, title, deadline, verified, origin, ref, url, preview, length}]}`; `?id=` → `{entry}` with full text |
| POST | `/api/admin/kb` | `{id?, category, title, text, country?, domain?, deadline?, source_title?, source_url?}`: no id = new, id = edit |
| POST | `/api/admin/kb/delete` | `{id}` |
| GET/POST | `/api/admin/policy` | `{competence?, limits?, style?, disabled_domains?, notify_email?, kb_review_days?}` → `{policy}` |
| GET | `/api/admin/clients` · `?id=` | client records; with id, also the cases |
| POST | `/api/admin/clients` | `{id, note}` consultant's note |
| POST | `/api/admin/rules` `{text}` · `/api/admin/auto` `{domain, level}` · `/api/admin/kb/verify` `{id, verified}` | |

Online settings (`LC_ENV`, `LC_HOSTS`, `LC_ORIGINS`, `LC_PUBLIC_URL`, `LC_TRUST_PROXY`, `LC_HSTS`, `LC_SMTP_*`, `LC_ADMIN_TOTP`): see `.env.example` and `../ARCHITECTURE.md`.

`deploy/` and `ops/` match this layout (`lc/`, `kb.db` in backups). Nothing is deployed yet.
