# LegalConsult.md — what was actually built (audit from code, 2026-11-06)

Read from the code, not the docs. Tests were not run in this audit.
Brief = `Concept New LegalConsultmd_261104_184026.pdf`, sections §1–§6.
Note on the brief: §6 tells the developer to propose the architecture, so choosing a stack is allowed. The question is whether each piece serves something the brief asked for.

## The building in one paragraph

One 2,109-line Python file (`server/server.py`) is the reception desk. It serves 8 hand-written HTML pages, keeps cases in one SQLite file, and phones Claude. No framework on either side: no React, no Next, no CMS, no build step, no web fonts, no outside scripts. Only one outside library is installed: `anthropic`. The front end is 8 pages + about 2,100 lines of plain JS/CSS. The stairs, spine, clouds and glass are drawn by code as SVG.

## 1. Technology → feature

| Technology | Powers | File | In brief? |
|---|---|---|---|
| Python 3, standard library web server | Whole back end, API, page serving | `server/server.py` | YES, §6 "arhitectura tehnică" is ours to propose. **But** §5 "arhitectură modulară": one 2,109-line file is not modular |
| SQLite (one file, `data/lc.db`) | Cases, accounts, sessions, audit book, settings, usage, offer counts | `server.py` | YES, §2 "păstrarea istoricului", §4 |
| Claude API (`anthropic` SDK, default model `claude-opus-5-5`, effort high) | Answers, clarifying questions, service drafts | `server.py` | YES, §3 "model lingvistic performant" |
| JSON file as knowledge base (33 entries, whole file sent in every prompt) | The agent's library | `server/kb/fiscal.json` | PARTLY, §3 "bază proprie de cunoștințe". No search, no upload, no documents |
| JSON price catalogue, 13 items | Prices page, offers | `server/catalog.json` | NO. Brief says only "achitarea online" |
| Plain HTML/CSS/JS, no framework | 8 pages | `site/` | YES, §2 |
| Code-drawn SVG | Stairs, spine, clouds | `site/assets/lc.js`, `stairs.js` | Not brief, comes from his sketches |
| Code-drawn glass wall | Deadlines block | `site/assets/glass.js` | NO |
| `localStorage` demo layer | Static demo with scripted answers and fake cases | `site/assets/store.js`, `lc.js`, `data.js` | NO, demo scaffolding |
| Python `smtplib` | E-mail codes, notifications | `server.py` `Mailer` | PARTLY, §4 "notificărilor", §2 "înregistrarea" |
| TOTP (6-digit authenticator code), written by hand | Admin second lock | `server.py` | YES, §4 "cabinet securizat" |
| Docker + Compose, read-only container | Server packaging | `server/deploy/` | NO, hosting choice (allowed by §6) |
| Cloudflare Tunnel (`cloudflared`) | Hides the server | `server/deploy/` | NO, hosting choice |
| Hetzner EU VPS (plan only) | The house | `ARCHITECTURE.md`, `ops/RUNBOOK.md` | NO, hosting choice |
| systemd timers + 15 bash scripts | Health, disk, backup, restore drill, install, harden | `server/ops/` | NO, operations |
| restic → S3 EU bucket | Encrypted nightly backup | `ops/backup.sh` | Supports §5 protection, not named |
| Tailscale (SSH) | Private server access | `ops/RUNBOOK.md` | NO |
| Python `unittest` (96 test functions) | Server tests | `server/tests/` | NO, QA |
| Eval runner (cases file) | Agent answer checks | `server/evals/` | NO, QA |
| Playwright (`playwright-core`) | Browser test suite | `03_docs/tests_browser/` | NO, QA, dev only |

Not used anywhere in the live site: Recraft, ComfyUI, any CDN, analytics, Google Fonts. Fonts are system placeholders (American Typewriter, Marion, system mono), so they only appear on Apple devices.

## 2. Features and endpoints

### Public and client

| Feature | Route | In brief? |
|---|---|---|
| Ask the assistant | `POST /api/ask` | YES §3 |
| Clarifying question, at most 2 | inside ask | YES §3 "solicita clarificări" |
| Sources on each answer | inside ask | YES §3 "indicarea surselor normative" |
| Labels „Generat de AI · nevalidat" / „Validat de consultant" | client views | YES §5 |
| Sensitive case detection → consultant | word list + model | YES §3 |
| Request a document or service | `POST /api/cases` | YES §1, §3, but see §3 below: no document is produced |
| Case list, tracking, timeline | `GET /api/cases`, `cont.html` | YES §2 |
| E-mail code login | `POST /api/auth/start`, `/verify`, `/logout`, `GET /api/me` | PARTLY: §2 asks for registration. Passwordless code is an AI choice. Anonymous use also stays open |
| Export my file | `GET /api/me/export` | Supports §5 data protection, not named |
| Erase my file | `POST /api/me/erase`, `/delete` | Supports §5, not named |
| Download an answer | `cont.js` | Not named |
| Offer shown under an answer | inside ask | NO |
| Accept an offer | `POST /api/cases/<id>/accept` | NO |
| Personal reminder date | `POST /api/cases/<id>/reminder`, `GET /api/me/reminders` | NO |
| Deadline calendar page | `termene.html`, 11 hard-coded dates | NO |
| Prices page | `preturi.html`, `GET /api/catalog` | Not named, prices implied by payment |
| Public KB reading | `GET /api/kb` | NO, brief says owner-administered |
| Health ping | `GET /api/health` | NO, operations |
| Privacy, terms, 404 pages | static | Implied by §5, not named |

### Owner cabinet (`admin.html`)

| Feature | Route | In brief? |
|---|---|---|
| Login key + TOTP | `POST /api/admin/login`, `/logout`, `GET /api/admin/check` | YES §4 |
| See all requests | `GET /api/cases` as admin | YES §4 |
| Review queue: edit, approve, reject, take over, deliver | `POST /api/cases/<id>` | YES §4 |
| Autonomy levels per domain | `POST /api/admin/auto` | YES §4 |
| Correction → reusable rule | `POST /api/admin/rules` | YES §4 |
| Mark KB entry as confirmed | `POST /api/admin/kb/verify` | PARTLY §5 "verificarea actualității" |
| Audit book | `GET /api/admin/audit` | YES §5 "trasabilitatea" |
| Token usage | `GET /api/admin/usage` | NO, cost guard |
| Edit prices + offer statistics | `GET/POST /api/admin/catalog` | NO |
| Mobile navigation | `admin.html` | YES §4 "inclusiv de pe telefon" |

### Silent machinery, not visible to anyone

Rate limits, daily AI token budget, 365-day auto-delete of cases, Origin and Host checks, hashed e-mails and codes, knowledge-base fallback when AI is off. Most support §5. The auto-delete rule and its 365-day number are AI decisions.

## 3. Real vs stub

**Real, works in code**
- Server, database, case flow, review queue, autonomy, rules fed into the prompt, audit book, login codes, reminders, export, erase.

**Wired but switched off**
- **AI.** No `server/.env` exists on this Mac, so no key. The assistant only returns stored knowledge-base text. The Claude path has never run with a real key in this folder as far as the code shows; the evals' 17/17 is `--kb` mode.
- **Real e-mail.** No SMTP set. Mail lands as files in `data/outbox/`.
- **Deployment.** Docker, tunnel, backup scripts are written. Nothing is online.

**Fake or hollow**
- **Payment: does not exist.** No gateway, no checkout, no order table. „Achitat" is a checkbox-style flag flipped by the admin. The admin payments table prints a literal `— MDL`. Free questions are stored as `paid=1`.
- **KB upload button is fake.** `admin.js` lists the filename in the table and marks „Încărcat". The file goes nowhere. The code comment says so: "listed locally, never sent anywhere".
- **„Prepare legal documents" is not done.** `draft_service` only writes a list of what papers the consultant should ask for. No contract, no template, no .docx or PDF output.
- **All 11 paid prices are `[—]`.**
- **KB is draft.** 33 entries, 32 unconfirmed. The 1 marked verified is the `ALL-CONTROL` entry, set in the file, not by a consultant. No consultant stamps exist in the database.
- **Static demo.** Opened without the server, the site runs scripted answers and fictional cases. `publish/lc-mvp` and `publish/display` are copies of this kind, not checked further here.
- **`lc.db` holds test data:** 33 cases, 3 accounts.

## 4. Third parties and where data goes

| Service | Status | What leaves |
|---|---|---|
| Anthropic (Claude API) | Not connected | Question text, conversation, today's date, country and client type, whole KB + catalogue, consultant rules. Per `ARCHITECTURE.md`, non-EU processor. Clients can paste personal data into the question; only a warning guards this |
| SMTP provider (Scaleway suggested) | Not chosen | Client e-mail address, case number, title of service, reminder dates |
| Cloudflare | Not connected | All traffic passes through, including TLS termination, so it can see client text in transit |
| Hetzner | Not connected | Hosts all data at rest |
| S3 EU bucket | Not connected | Encrypted backup |
| Tailscale | Not connected | Admin access only |
| Payments (MAIB, Netopia, Stripe, Paynet) | Research text only, no code | Nothing |
| ANAF / SFS | Research text only, no code | Nothing |

Today nothing leaves the Mac. Site pages load no outside resources.

## 5. Not traceable to the brief — candidate AI inventions

Check each against 01_his_words.md before cutting. Some may be his verbal decisions.

**Business model the AI wrote in**
1. Fixed-price catalogue of 13 items, and every item in it (D212, CET18, TVA registration, monthly bookkeeping…)
2. "First answer free", "never hourly", "payment after confirmation"
3. Offers under answers + accept flow + offer statistics
4. Protector persona wired into the agent's system prompt: „nu sunteți singur în fața statului", "people without money", "ocrotitor, nu vânzător"
5. Deadline calendar + 11 hard-coded dates + personal reminders

**Scope**
6. **Romania.** Brief says "dreptul Republicii Moldova", only. ANAF, D300, D212 are additions. 15 of 33 KB entries are RO-only
7. **Fiscal instead of legal.** Brief is a legal platform. The agent is prompted as "asistentul fiscal". KB has 33 tax entries and 0 under the "Juridic" domain; no legislation, case law, act templates. Memory records e-fiscal as his own words on 2026-11-05, so this pivot may be his. The size of it (legal reduced to a "second room") needs his confirmation

**Interface**
8. Glass-block wall
9. Country/client switches (MD/RO, firm/person)
10. Public KB endpoint

**Infrastructure beyond need right now**
11. Cloudflare Tunnel, Docker hardening, restic, restore drills, Tailscale, 15 ops scripts: a large finished plant for a site with no key, no company, no prices
12. Anonymous-use mode alongside accounts (browser token, merging on login)
13. 365-day auto-delete; 730-day audit retention

**Not inventions, but padding**
14. `ARCHITECTURE.md` carries stale test counts, and still describes magic links, which were not built (code login was)

## 6. What the brief asks for that is missing

| Brief | Gap |
|---|---|
| §1, §2 online payment | Nothing built. Blocked on a company + merchant contract |
| §1 "consultații personalizate, inclusiv de durată" | No long-running consultation. A case is one question plus follow-ups; no live consultant-to-client thread, no scheduling |
| §1, §3 legal scope, Moldovan law | KB has no legal content |
| §3 KB holds legislation, jurisprudență, modele de acte, opinii, documente | KB is 33 short tax notes in one JSON file. No document storage |
| §3 "actualizare permanentă", §4 "încărcarea, organizarea și actualizarea" | Upload is fake. Editing KB means hand-editing a file on the server |
| §3 "pregăti proiecte de documente juridice" | Not built. No templates, no document output |
| §3 "domeniile de competență, limitele, stilul" as owner-set rules | Only free-text rules. Scope and style live in the hard-coded prompt |
| §4 "gestionarea clienților" | Clients are only a list of cases. No client record |
| §4 "gestionarea plăților" | Placeholder table |
| §4 "notificărilor" | Fixed e-mails only. No owner alert on new case, no control panel for them |
| §5 "verificarea actualității legislației" | One manual stamp per entry. No date check, no expiry, no source-change alert |
| §5 "arhitectură modulară" | One 2,109-line server file |
| §6 costs: initial and recurring | Partial, `[de verificat]` estimates in `ARCHITECTURE.md`; no proper estimate |
| Client document upload | Not in brief explicitly, but `consultații` need it. Absent |

## Bottom line for the rebuild

- **Keep, it follows the brief:** case flow, review queue, autonomy levels, rule creation, labels, sources, audit book, two-store separation, admin TOTP. No visual opinion in any of these.
- **His decision first:** items 1–7 above.
- **Fix to match the brief:** real KB upload and editing, document drafting, payment table when a company exists, split the server into rooms.
- **Nothing in the stack blocks a full front-end rebuild:** pages talk to `/api` through `store.js`; the server does not care how the pages look.
