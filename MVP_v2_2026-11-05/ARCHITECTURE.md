# LegalConsult.md — Architecture

Target architecture, written as a building. Status 2026-11-05.
Marks: **[sigur]** checked at the source · **[de verificat]** found in secondary sources or stale, confirm before acting.

---

## 0. The sheet

```
                        STREET (internet)
                              │
          ┌───────────────────┴───────────────────┐
          │  GATE — Cloudflare                     │  hides the address, TLS, blocks floods
          │  (DNS + proxy, or Tunnel)              │
          └───────────────────┬───────────────────┘
                              │ one corridor, no open doors
  ┌───────────────────────────┴────────────────────────────────────┐
  │  HOUSE — one small EU server (Hetzner, Falkenstein/Helsinki)    │
  │                                                                 │
  │   FRONT ROOM        RECEPTION DESK        CONSULTANT'S OFFICE   │
  │   site/  (static)   server.py  /api       admin.html            │
  │                         │                                       │
  │        ┌────────────────┼──────────────────────┐                │
  │        │                │                      │                │
  │   ARCHIVE ROOM      LIBRARY                CALL BOX             │
  │   lc.db (cases)     kb/fiscal.json         → Claude API         │
  │   client data       law, curated           (key lives here,     │
  │   NEVER mixes ───── with the library        in .env, 0600)      │
  │        │                                                        │
  │   NIGHT SAFE  → encrypted copy every night, other provider, EU  │
  └─────────────────────────────────────────────────────────────────┘
          │                         │                      │
     POST OFFICE              BANK COUNTER            STATE WINDOWS
     magic-link mail          MAIB · Netopia          ANAF e-Factura / SPV
     (EU sender)              (hosted pay page)       SFS e-Factura / Cabinet
```

**Measures**

| | MVP (today) | Private beta | Paid launch |
|---|---|---|---|
| Server | your Mac, 127.0.0.1 | 1 VPS, 2 vCPU · 4 GB · 40 GB | same VPS, one size up if needed |
| Rent / month | 0 | ≈ €5–8 server + €0 Cloudflare **[de verificat]** | ≈ €10–20 + payment fees |
| AI budget / day | env `LC_DAILY_TOKENS` = 3 M tokens | 3 M (≈ €12–20/day ceiling at list price) | set from real usage |
| Data kept | 365 days after last touch | 365 | your decision with the consultant |
| People inside | you | you + 1 consultant + ≤ 50 clients | public |

---

## 1. What is built today (MVP, hardened)

One process, one file: `server/server.py`. It is the reception desk. It serves the front room (site), keeps the archive (cases in SQLite), and calls the AI.

- **Doors.** Only same-site forms can post (Origin check). Only JSON. 64 KB per letter. Unknown hosts are turned away (stops "DNS rebinding"). No directory listings, no hidden files, no stack traces.
- **Locks.** Admin key: 5 wrong tries from one address → 15 minutes closed. Every admin act is written in the **audit book** (who-what-when, never the client's words).
- **Queues.** Per browser: 40 questions / hour. Per address: 120 / hour. Addresses are kept only as scrambled fingerprints, in memory, and the scramble key changes at every restart.
- **Archive.** One lock on the archive door: two people cannot edit the same case at once. Clients can **take their file home** (`/api/me/export`) or **burn it** (`/api/me/erase`). Untouched files are shredded after `LC_RETENTION_DAYS`.
- **Library.** The server never writes the law book. The consultant's "Confirmed" stamps sit in the archive; if the page text changes, the stamp falls off.
- **Call box (AI).** Streams, so a slow answer never hangs the desk; hard stop at 120 s. Daily token budget. If the AI refuses → the consultant takes the case. If it is cut off, fails or the budget is spent → the desk answers from the library, labelled. The log records token counts only, including cache hits.
- **BRAND §4 in the walls.** "Control fiscal" is locked to *Preia consultantul*; any mention of control, enforcement, court, appeal sends the case to the consultant, whatever the AI says. Sources are filtered to library ids. No source → approval required.

Checked by 51 tests (`server/tests`) and 17 eval questions (`server/evals`).

---

## 2. Where the house stands (hosting)

### The honest frame on anonymity
You can hide **the Mac** and **your private name from the code, the logs and the servers**. You cannot run a paid consultancy without a **named legal entity**: Moldovan and Romanian e-commerce rules, every bank acquirer, GDPR (the "controller" must be identified), and ANAF/SFS mandates all require the company's name, IDNO/CUI and legal address on the site. MAIB lists *IDNO, legal name and legal address on the site* as a condition. [sigur — https://docs.maibmerchants.md/main/en/integration/requirements.md]
So the goal is: **the company is visible, you are not**. The company owns every account; you appear only where a registry requires an administrator.

### Options compared

| | Cloudflare Workers + D1 | Cloudflare Tunnel → small VPS | Fly.io | Hetzner VPS (+ Cloudflare in front) | Render |
|---|---|---|---|---|---|
| Fits today's code | No — rewrite (JS or Python Workers, no sqlite file, no long requests) | **Yes, as is** | Yes (container) | **Yes, as is** | Yes (container) |
| EU data | D1 `jurisdiction=eu`, set at creation, cannot change [sigur — https://developers.cloudflare.com/d1/configuration/data-location/] | where the VPS is | choose `fra`/`ams` region | DE/FI data centres | Frankfurt region |
| Origin IP hidden | yes (no server) | **yes, no open port at all** | Fly edge | yes if firewall allows only Cloudflare | Render edge |
| Account identity | email + card | email + card (VPS separate) | card | **ID check with document + selfie for new accounts** [sigur — https://docs.hetzner.com/general/security-and-identify/fraud-prevention-faq/ ; https://idtechwire.com/hetzner-adds-idenfy-identity-checks-to-cloud-customer-onboarding/] | card |
| Cost, small | free tier, then ≈ $5/mo **[de verificat]** | Tunnel free + VPS | ≈ $5–10/mo **[de verificat]** | ≈ €4–8/mo **[de verificat]** | ≈ $7+/mo, disk extra **[de verificat]** |
| Long AI calls (30–120 s) | awkward | fine | fine | fine | fine |
| Persistent disk | D1 | local disk | volume (one region) | local disk | paid disk |

Prices: https://www.hetzner.com/cloud · https://fly.io/docs/about/pricing/ · https://render.com/pricing · https://developers.cloudflare.com/workers/platform/pricing/ — all **[de verificat]**, they move.

**Recommendation: Hetzner VPS in the EU, reached only through a Cloudflare Tunnel.** The server opens no port to the street; the tunnel dials out to Cloudflare. Nobody can find the house's address, and the code runs unchanged. Open accounts **in the company's name, paid by the company card**. Hetzner will check an ID: that is the administrator's ID, seen by Hetzner, not published. If that is unacceptable, the same layout works on another EU VPS provider that accepts company verification, or on Fly.io (`fra`).
Keep Workers + D1 for later only if traffic grows; it means rewriting the desk.

Settings for the move (already in the code): `LC_HOST=127.0.0.1` (tunnel connects locally), `LC_HOSTS=legalconsult.md`, `LC_ORIGINS=https://legalconsult.md`, `LC_TRUST_PROXY=cloudflare`, `LC_HSTS=1`.

### Where the API key lives
In one file on the server: `server/.env`, readable only by the service user (`chmod 600`), never in the site, never in a commit, never in a log. Use a **separate Anthropic workspace and key per stage** (beta, production) with a monthly spend limit set in the Anthropic console, on top of `LC_DAILY_TOKENS`. Rotate the key if a laptop or the server is replaced.
Note: Claude API inference geography is `us` or `global` (no EU-only option in the API parameters) — the Anthropic API is a **processor outside the EU**; it needs a line in the privacy notice and Anthropic's DPA / SCCs. [sigur for the parameter values — bundled Claude API docs, `inference_geo`; DPA: https://www.anthropic.com/legal/commercial-terms — **[de verificat]** for current terms]. Clients' names and codes should not be sent to the AI: the desk sends only the question text; tell clients not to paste IDNP/CNP.

### Domain and mail identity
Register `legalconsult.md` through a registrar with WHOIS privacy, in the company's name. Use a role address (`contact@`, `noreply@`) on every account; no personal mailbox anywhere.

### GDPR and Moldova
- RO clients: GDPR applies directly. EU hosting keeps transfers simple.
- MD clients: **Law 195/2024 on personal data protection replaced Law 133/2011 and is reported in force since 23 Aug 2026** — the brief says "Legea 133"; that is likely out of date. **[de verificat — https://ecom.md/en/blog/protectia-datelor-lege-195-2024 ; https://datepersonale.md/en/data-controller/data-transfers/]** EU/EEA transfers were already free under the 2022 amendment.
- Already in the desk: export, erase, retention, no client text in logs. Still needed: privacy notice, controller identity, a records-of-processing sheet, a breach procedure, DPAs with Hetzner, Cloudflare, Anthropic, the mail provider.

---

## 3. The bank counter (payments)

Rule for all: **hosted payment page** (the client types the card on the bank's page, not ours). We never touch card numbers; PCI scope stays minimal.

| | Who can sign | What they ask | Integration | Notes |
|---|---|---|---|---|
| **MAIB e-commerce** (MD) | MD legal entity (SRL, SA, ÎI…) that is a MAIB client | HTTPS site, T&C page with privacy/refund/delivery, checkbox consent, IDNO + legal name + address on site, payment confirmation e-mail, card logos | REST API, merchant portal, Postman collection, test environment | [sigur — https://docs.maibmerchants.md/main/en/integration/requirements.md]; contact ecom@maib.md [secondary — https://wordpress.org/plugins/payment-gateway-wc-maib-checkout/] |
| **Paynet** (MD) | merchant contract with Paynet Business | registration, API keys after contract | wallet + cards + QR; payment links | public API docs not found **[de verificat — https://paynet.md ; https://support.ecom.md/en/integrations/podkliuchenie-oplaty-cherez-paynet-i-bpay]** |
| **Moldindconbank** (MD) | MICB client, contract | individual terms | gateway (older source: OpenWay) | rates not public; old figures ~2–3.5 % + fee **[de verificat — https://ecommerce4all.md/en/module/e-payment/offers-and-possibilities/]** |
| **Netopia** (RO) | RO business, signed contract, activated point of sale linked to the domain | contract + onboarding | API v2 with API key; separate sandbox | [sigur — https://doc.netopia-payments.com/docs/get-started ; https://doc.netopia-payments.com/docs/payment-api/v2.x/intro] |
| **EuPlătesc** (RO) | RO business, signed contract | contract first, then MID + key | redirect + HMAC-signed IPN callback | docs thin **[de verificat — https://www.drupal.org/project/commerce_euplatesc]** |
| **Stripe** (RO) | businesses incl. sole proprietors **located in Romania**; not available for a Moldovan entity | RO entity, RO bank account, tax ID | best API; Checkout hosted page | [sigur RO — https://stripe.com/en-be/legal/ssa/ro ; MD not supported: https://support.stripe.com/questions/requirements-to-open-a-stripe-account-in-another-country] |

**Recommendation:** one company per side is the clean way — **MD SRL → MAIB**, **RO SRL (or a RO branch) → Netopia or Stripe**. If only one company exists, start with that country's acquirer and serve the other country by invoice + bank transfer until the second entity exists. The desk gets one new room: an order table and a signed-callback endpoint per provider; cases flip `paid` only on a verified callback.

---

## 4. The state windows (official integrations)

### Romania — ANAF
- **e-Factura API** — public, documented; no accreditation of the software. Access is per company: **OAuth2**, the user logs in once on `logincert.anaf.ro` **with a qualified digital certificate**, the app gets a token (refresh valid ≈ 365 days). Requires the company registered in **SPV** with the right to use the service. Developers register an "application" on anaf.ro (Servicii Online → Dezvoltatori aplicații) and receive client id + secret. **[de verificat — secondary: https://anafpy.readthedocs.io/en/latest/anaf-reference/oauth/authentication/]**
- Operations: `upload` (XML UBL/CIUS-RO) → `stareMesaj` (status by upload index) → `descarcare` (signed ZIP) → `listaMesaje`; test and production environments. Official endpoint list: https://static.anaf.ro/static/10/Anaf/Informatii_R/Servicii_web/url_eFactura.html [sigur — the page exists; host names differ between old certificate mode `webserviceapl.anaf.ro` and OAuth `api.anaf.ro` **[de verificat]**].
- **Mandate model (SPV):** a client can be represented in SPV by an **împuternicit**; the quality is proven by a power of attorney, authentic or under private signature, registered with ANAF. For individuals the mandate must be general for SPV. **[de verificat — https://www.fiscalitatea.ro/precizari-anaf-cu-privire-la-inregistrarea-in-spv-prin-reprezentant-desemnatimputernicit-22878/ ; https://www.contzilla.ro/reprezentarea-prin-imputernicit-la-anaf/]**. In practice: our company's representative holds a qualified certificate; each client signs a mandate; we file D300/D112/D212 through SPV for them, and call e-Factura with the client's OAuth consent.
- Declarations (D300, D112, D212) themselves are filed as signed PDF/XML via SPV or "e-guvernare"; there is no general public REST API for filing them **[de verificat]**.

### Moldova — SFS
- **SIA e-Factura** offers an **API for accounting systems**: the company creates a dedicated **API user** in e-Factura, the accounting system authenticates, gets a session token, uploads invoices; in the "semi-automated" mode the invoices are **signed later, by hand, in the web interface** (no certificate needed at upload). Integration guide (2025): https://efactura.sfs.md/Help/Ghid_integrare_Semi_Automatizata.pdf [sigur — the guide exists; endpoint details not extracted here **[de verificat]**]. Background: https://monitorul.fisc.md/monitorul/dezvoltarea-sia-e-factura.html
- **Cabinetul personal al contribuabilului** (servicii.fisc.md): a person logs in, then sees the companies and roles assigned to them. A taxpayer can act through a representative with a confirmed power of attorney; since 2023 all declarations are filed electronically and need an electronic signature. [sigur — https://monitorul.fisc.md/en/editorial/accesul-la-cabinetul-personal-al-contribuabilului.html ; https://monitorul.fisc.md/en/monitorul/sfs-despre-obligatia-confirmarii-corespunzatoare-a-imputernicirilor-reprezentantilor-contribuabilului.html]. No public API for filing CET18/VEN12 for third parties was found **[de verificat]**: filing stays a consultant task in the Cabinet, with the client's mandate and our signature (MSign / mobile signature **[de verificat]**).

### Public vs accreditation

| | Public, free to integrate | Needs per-client consent / certificate | Needs accreditation or contract |
|---|---|---|---|
| ANAF e-Factura API | docs, test env | OAuth with qualified cert, SPV rights | app registration (self-service) |
| ANAF SPV filing | — | qualified cert + mandate | — |
| SFS e-Factura API | guide | API user created by each company | — **[de verificat]** |
| SFS Cabinet | — | electronic signature + mandate | — |
| MAIB / Netopia / EuPlătesc / Paynet | test docs | — | merchant contract, company |

---

## 5. Front doors for people (real accounts)

Today a client is an anonymous browser token. For the beta, add accounts **without passwords**:

- **Magic link** by e-mail (one click, 15 min, single use) as the main door; **6-digit code** as the fallback for phones that open links in another browser. Store only a hash of the link/code. Session = HttpOnly, Secure, SameSite=Strict cookie, 30 days.
- On first login, the browser token's cases are attached to the account (one-time merge).
- Consultant login: same magic link + a second factor (TOTP app). Retire the shared admin key.
- **Mail provider:** EU-hosted, transactional only. **Scaleway Transactional Email** (France, GDPR, does not store custom headers, API or SMTP) [sigur — https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/]; pricing ≈ pay-as-you-go **[de verificat — https://www.scaleway.com/en/transactional-email-tem/]**. Alternatives: Mailgun EU region, Brevo (FR) **[de verificat]**. Send from `noreply@legalconsult.md` with SPF, DKIM, DMARC.

---

## 6. Night safe and watchman (backups, monitoring)

- **Backups:** every night `sqlite3 .backup` (safe while running) → encrypt with `age` → copy to a second EU provider (object storage) **under a different account**. Keep 7 daily, 4 weekly, 6 monthly. Restore test once a month. The library file (`kb/`) and `.env` are backed up separately; `.env` only in your password manager.
- **Monitoring:** an external ping on `/api/health` every 5 min (any EU uptime service, alert to the role mailbox). Disk-space alert at 80 %. Read `GET /api/admin/usage` weekly: tokens, cache reads, refusals, errors. The JSON log has no personal data, so it may be shipped to a log service; keep 30 days.
- **Updates:** unattended security updates on the VPS; Python dependencies pinned (`requirements.txt`), updated monthly after the tests pass.

---

## 7. Phases

| Phase | What | Gate to the next |
|---|---|---|
| **0 · MVP local** (now) | Mac, KB mode, tests + evals green | API key; evals pass in AI mode (17/17, cache reads > 0) |
| **1 · Private beta online** | Hetzner VPS + Cloudflare Tunnel, EU; magic-link accounts; mail; nightly backup; privacy notice; ≤ 50 invited clients, free | consultant validates ≥ 100 answers; correction rate measured; legal pages reviewed |
| **2 · Paid launch** | company + merchant contract (MAIB / Netopia); order table + signed callbacks; mandates for SPV / Cabinet; ANAF e-Factura OAuth for clients who want e-Factura set-up | — |
| **Later** | SFS e-Factura API link; bookkeeping subscription; move to Workers only if load demands it | |

---

## 8. Top 5 decisions

1. **EU VPS behind a Cloudflare Tunnel**, no open ports, accounts owned and paid by the company. Code runs as is.
2. **The company is the face, not you.** One legal entity per country for payments (MD SRL → MAIB; RO → Netopia/Stripe). Nothing personal in code, commits, headers or logs — already true of the server.
3. **API key only in `server/.env` on the server**, separate key per stage, spend limit in the console plus `LC_DAILY_TOKENS`. Anthropic listed as a non-EU processor in the privacy notice.
4. **Passwordless accounts** (magic link + code), consultant with TOTP; EU transactional mail.
5. **Encrypted nightly backup to a second EU provider + health ping**, restore-tested monthly.

## 9. Needs the owner

- `ANTHROPIC_API_KEY` (then run `evals/run.py` in AI mode and read the cache line).
- A legal entity (MD and/or RO), a bank account, and a merchant contract — nothing in payments moves without it.
- Decide the retention period with the consultant (default 365 days; Romanian/Moldovan bookkeeping law may require longer for invoices and filed declarations — these belong to a separate, purpose-limited archive).
- Who holds the qualified certificate / electronic signature for SPV and the Cabinet, and the mandate templates.
- Confirm Law 195/2024 status for Moldova with a lawyer; update any text that cites "Legea 133".
