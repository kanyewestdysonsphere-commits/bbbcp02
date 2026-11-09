# Back-end redesign — business frame (2026-11-06)

What changed in `server/` to serve BRAND §3b ("teach freely, charge for the act"), and the research behind it.
Marks: **[sigur]** checked at the source · **[de verificat]** secondary or not found.

## 1. The catalogue of human acts

Rule: every paid item is **one act a human does**, at a **fixed fee**, never hourly. The free tier is the explanation; the fee is the filing, the signature, the letter to the authority.

| id | act | country | for | why it is a human act |
|---|---|---|---|---|
| `intrebare-ai` | first answer (free) | MD+RO | both | — |
| `calendar-termene` | deadline calendar (free) | MD+RO | both | — |
| `consultatie` | one-off consultation | MD+RO | both | judgement on one situation |
| `md-cet18` | CET18 filed for the client | MD | person | filing needs a mobile/electronic signature and a mandate [sigur — https://monitorul.fisc.md/monitorul/cet18-termenul-limita-de-depunere-a-declaratiei-expira-la-30-aprilie.html] |
| `ro-d212` | D212 filed for the client | RO | person | filed via SPV / e-guvernare with a qualified certificate or by an împuternicit [sigur — https://www.anaf.ro/declaratii/Ghid_Precompletare_Declaratie_Unica_D212_2026._v1.pdf] |
| `declaratie-firma` | one company declaration (D300, D101, TVA12, VEN12…) | MD+RO | firm | signed filing under mandate |
| `md-tva-inreg` / `ro-tva-inreg` | VAT registration | MD / RO | firm | a request to the authority |
| `md-efactura` / `ro-efactura` | e-Factura set-up | MD / RO | firm | per-company API user / OAuth with a qualified certificate (see ARCHITECTURE §4) |
| `raspuns-notificare` | reply to an ANAF/SFS notice | MD+RO | both | a letter to the authority |
| `imputernicire` | mandate (împuternicire) set-up | MD+RO | both | the legal basis for filing on someone's behalf |
| `contabilitate-lunara` | monthly bookkeeping (subscription) | MD+RO | firm | the one recurring item; fixed monthly fee |

Prices: **none found that can be cited.** Public price pages for these acts in MD and RO are rare; one RO blog estimate (≈150–250 lei/month for an external accountant) is not a tariff **[de verificat — https://folositor.ro/ghid/d212-declaratia-unica-ghid-pas-cu-pas]**. Every paid item ships with `"price": null, "price_label": "[—]"`. The owner sets them (by hand in `server/catalog.json`, or `POST /api/admin/catalog`).

## 2. What the free tier gives

The free answer must leave the person able to act alone where that is possible:
- what the situation means, in plain words;
- the steps they can take themselves;
- the deadline — **only** copied from the KB `deadline` field or the user's own text, never computed (`pick_deadline`);
- what papers to gather and keep;
- one `next_action` sentence;
- what needs a human, and why (`offer.why`).

What stays paid: the act itself (filing, signature, the letter, the mandate). The answer never hides a step to sell one — the system prompt says so explicitly, and the KB mapping returns no offer for pure-information entries (VAT rates, dividends, micro-enterprise rules, patents, the MD–RO convention).

## 3. Consent and conversion ethics

- **No AI overclaim.** The FTC's final order against DoNotPay (Jan 2025, $193,000) bars claiming the service performs like a lawyer without evidence; the complaint was that the "robot lawyer" was never tested against human lawyers and no attorneys checked it **[sigur — https://www.ftc.gov/node/87474]**. Here: every AI answer stays labelled „Generat de AI · nevalidat”; a consultant validates; the offer object never claims an outcome.
- **AI disclosure.** EU AI Act Art. 50 requires telling people they are dealing with an AI system **[sigur — https://eur-lex.europa.eu/eli/reg/2024/1689/oj]** — already the label above.
- **No dark patterns.** FTC staff report *Bringing Dark Patterns to Light* (2022): hidden costs, forced continuity and hard cancellation are the categories to avoid **[secondary — https://www.hunton.com/privacy-and-information-security-law/ftc-releases-report-on-dark-patterns]**. In the back end: at most **one** offer per reply; the price label (even "[—]") travels with the offer before any commitment; accept creates a request, **not a payment** (`paid:false`, `payment:"after_confirmation"`); the consultant confirms price and steps first; no offer at all on sensitive cases (control, enforcement, court), where people are most afraid; on other referrals only the consultation.
- **Counts, not people.** Conversion is measured as shown/accepted per catalogue item per day (`offer_stats`), with no client text and no per-person tracking.

## 4. Deadlines and reminders, privacy-first

- The reply's `deadline` is a string from the KB or the user; nothing is inferred.
- A reminder is **opt-in per case**: the client picks a date (`POST /api/cases/<id>/reminder`). Only the date is stored, on the case; it is erased with the case.
- Anonymous clients see due reminders in the site (`GET /api/me/reminders`); nothing leaves the server.
- Clients with an e-mail account get one plain-text mail when the date comes (hourly job, `remind_sent` flag, sent once). The mail holds the case id, the date and the KB deadline — never the question text. No images, no tracking links.
- This is data minimisation and privacy by default, GDPR Art. 5(1)(c) and Art. 25 **[sigur — https://eur-lex.europa.eu/eli/reg/2016/679/oj]**.

## 5. Accounts and mail

- Optional login: e-mail + 6-digit code. Codes are HMAC-hashed with a server secret (`data/secret`), live 10 minutes, 5 wrong tries void a code, one code per address per minute, 5 per address and 20 per IP per hour. The same reply for new and known addresses.
- Session: random 32-byte id, stored hashed; cookie `lc_sid`, HttpOnly, SameSite=Lax, Secure when `LC_HSTS=1` (default in `LC_ENV=prod`), 30 days.
- On login the browser token's cases move into the account; anonymous use keeps working.
- Consultant: `LC_ADMIN_TOTP` (base32) turns on a TOTP second factor (RFC 6238, ±30 s, single use). With it set, the `X-LC-Admin` header alone is refused; `POST /api/admin/login {key, code}` gives a 12-hour `lc_adm` cookie (SameSite=Strict).
- Mail: SMTP by env (`LC_SMTP_*`, STARTTLS default); without SMTP, mails go to `data/outbox/*.eml` (0600). Events: login code, case validated, service request received, reminder due. Romanian, plain text.
- Later: an EU transactional provider (ARCHITECTURE §5) plugs in as SMTP; nothing in the code changes.

## 6. Needs the owner

- Prices for every paid item (and whether the MD+RO items carry one label for both currencies).
- Catalogue choices: keep or drop `raspuns-notificare` (a notice can turn into a control — the consultant decides), whether `contabilitate-lunara` is offered from salary and IT-park answers, and the free/paid line in `OFFER_FOR_KB` (server.py).
- SMTP account and sender address; `LC_PUBLIC_URL`; a TOTP secret for the consultant (`server.py totp-secret`).
