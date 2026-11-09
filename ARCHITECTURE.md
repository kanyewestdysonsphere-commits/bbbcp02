# LegalConsult.md — Architecture

Basis: `Concept New LegalConsult.md.pdf` (PDF §6 asks the developer for the architecture, AI integration, phases, costs).
Rewritten 2026-11-06 to match the code. Old long version with all research links: `archive/pre_purge_2026-11-06/ARCHITECTURE.md`.
Marks: **[sursă, dată]** checked · **[de verificat]** not confirmed, check before paying.

## 1. The building

One process, one port. `server/server.py` is the door; the rooms are in `server/lc/`.

| Room | Job | PDF |
|---|---|---|
| `config.py` | Settings from env | §5 |
| `store.py` | Client store: `data/lc.db` (cases, accounts, audit, threads, notes) | §2, §5 |
| `kb.py` | Knowledge store, apart: `kb/fiscal.json` read-only + `data/kb.db` | §3, §5 |
| `agent.py` | Prompts, owner policy, Claude, autonomy routing, drafts | §3, §4 |
| `clients.py` | Client records for the owner | §4 |
| `mail.py` | Client and owner e-mail | §4 |
| `auth.py` | E-mail code, admin key + TOTP, rate limits | §2, §4 |
| `health.py` | Health checks, refuses unsafe prod config | §5 |
| `web.py` | Routes, static pages | all |

Front end: plain HTML/CSS/JS in `site/`, no framework, no outside requests.
Only outside library: `anthropic`. Python standard library for the rest.

## 2. AI integration

- Model: Claude API, set by `LC_MODEL`. Off until `ANTHROPIC_API_KEY` is in `server/.env`. Without it: knowledge-base mode, exact stored text, no drafting.
- Short KB entries go in the cached prompt. Long documents are searched per question; the best fragments go in the last turn.
- Competence, limits, style are owner settings (`/api/admin/policy`). Legal and e-fiscal carry equal weight (his ruling, 2026-11-06).
- Scope: Republic of Moldova only (PDF §1; his order 2026-11-06). New cases are stored as `MD`, old cases keep their country. Romanian KB entries and evals: `archive/kb_romania_2026-11-06.json`, `archive/evals_romania_2026-11-06.json`.
- Autonomy per domain: automat, cu aprobare, preia consultantul. Corrections become rules.
- Every AI text carries its label. Drafts reach the client only after validation.
- The Claude path has run only against a fake client in tests.
- Claude API is a processor outside the EU: the privacy page must say so. **[de verificat]** current DPA terms.

## 3. Where it stands

Plan, not deployed: EU VPS behind a Cloudflare Tunnel, no open ports. Docker in `server/deploy/`, operations in `server/ops/` and `ops/RUNBOOK.md`. Nightly restic backup covers `lc.db`, `kb.db`, key files. Accounts belong to the company, not to a person.

## 4. Payments

Not built. PDF §1, §2, §4 ask for it; it needs a company and a merchant contract first. Today „achitat” is a manual flag and the server says `payments_online: false`.
Rule: hosted payment page, card numbers never touch the site. Candidates from the old research, all **[de verificat]**: MAIB, Paynet.

## 5. Phases

| Phase | What | Gate |
|---|---|---|
| 0 · Local | Front end to his blueprint, server to the PDF. Here now | His approval of the site |
| 1 · Knowledge | Consultant loads legislation, case law, act models, opinions; confirms entries | KB holds real legal content |
| 2 · AI on | API key, evals in AI mode, consultant judges answers and drafts | Consultant accepts quality |
| 3 · Private beta | Company accounts, VPS, tunnel, mail, backup; lawyer reviews privacy and terms | Restore test passes, invited clients only |
| 4 · Paid launch | Merchant contract, order table, signed callbacks | — |

## 6. Costs

Estimates. Nothing is bought except what he has decided.

**Initial**

| Item | Amount | Mark |
|---|---|---|
| Design assets: Recraft API | $10 | his budget, 2026-11-06 |
| Design assets: Gemini image credit | $5 minimum prepay | [aistudio.google.com/docs/billing, 2026-11-06] |
| Domain | [—] | [de verificat] |
| Company registration | [—] | [de verificat] |
| Lawyer review of privacy and terms | [—] | [de verificat] |
| Merchant contract set-up | [—] | [de verificat] |

**Recurring, per month**

| Item | Amount | Mark |
|---|---|---|
| EU VPS | ≈ €5–8 | [de verificat] |
| Cloudflare Tunnel | €0 | [de verificat] |
| Backup storage | [—] | [de verificat] |
| Transactional mail | [—] | [de verificat] |
| Claude API | Depends on use. Hard daily stop: `LC_DAILY_TOKENS`, default 3 M tokens | price [de verificat] |
| Card fees | [—] | [de verificat] |

## 7. Needs the owner

API key · company · consultant's legal material · lawyer · retention period (default 365 days is an AI choice, not a ruling).
