# LegalConsult.md — front-end map

Plain HTML, CSS and JS. No build, no web fonts, no external requests.
Two modes, same pages:
- **remote**: `server/server.py` serves `site/`. It overrides `assets/api-config.js` with `LC_API=true`.
- **static**: any file server. The scripted demo runs and cases live in `localStorage`.

## Files

| File | What it holds |
|---|---|
| `index.html` | Home, rebuilt 2026-11-06 around BRAND §3b: hero „Nu sunteți singur în fața statului” + free ask box, promise strip, § 1 three steps with their cost, § 2 free vs fixed price (two rooms), § 3 next deadlines on the glass wall, flare, chat with the „Ce urmează” bar, FAQ |
| `preturi.html` | Cum lucrăm (4 steps on the corridor), the fixed-price catalogue (filters), the service request form (`?s=<catalog id>` preselects), four rules |
| `termene.html` | Deadline calendar: next date + days left per form, filters, „Ce trebuie să fac?” → `index.html?q=…#agent`, what to do when late |
| `cont.html` | Client account: active cases, case trail, history, documents, payments, privacy |
| `admin.html` | Consultant cabinet: review queue, all cases, AI autonomy, knowledge base, rules, payments |
| `confidentialitate.html` | Privacy notice. **Draft**: covers Legea 133/2011 and GDPR, Anthropic as the AI provider, separate stores, export and erasure |
| `termeni.html` | Terms. **Draft**: AI answers are informative, the role of human validation, no guarantee before validation |
| `404.html` | Not found. GitHub Pages uses it automatically. `server.py` does not serve it yet |
| `assets/lc.css` | Design system: tokens, base, components, chrome, sections, app pages, responsive, motion (8 sections) |
| `assets/state.css` | States on top of lc.css: chat context, waiting, errors, sources, validated, login, loading/empty/offline, legal pages, print |
| `assets/lc.js` | Visuals (building, spine, flare, clouds), drawer, context chips, deadlines, catalogue, the assistant (next step, offer, accept), the request form |
| `assets/data.js` | `LC_CATALOG` (copy of `server/catalog.json`, the static fallback), `LC_DEADLINES`, `LC_nextDate()` |
| `assets/glass.js` | The glass-block wall (`[data-glass]`): bricks refract the blueprint stairs; right half drawn, left half mirrored on the axis |
| `assets/store.js` | Data layer `LCStore`: remote (fetch + 5 s poll, emits only on change) or static (localStorage, demo seed). Also `catalog()`, `accept()`, `remind()`, `me()`, `authStart/Verify/Logout()` |
| `assets/cont.js` | Account rendering, print and .txt download |
| `assets/admin.js` | Cabinet: login, review actions, dialog, autonomy, KB verify |
| `assets/api-config.js` | `LC_API=false`. The server replaces it |
| `assets/stairs.js` | Stair geometry for the hero |
| `img/brand/`, `assets/brand.css`, favicon links, `.brand` markup | Owned by the brand agent |

## Storage

| Key | Where | What |
|---|---|---|
| `lc.token` | localStorage | Anonymous browser token (remote: links cases to this browser) |
| `lc.ctx` | localStorage | Chosen country and client type |
| `lc.chat.v2` | sessionStorage | This tab's conversation (messages, case link, pressed buttons). "Conversație nouă" clears it |
| `lc.admin` | sessionStorage | Admin key, this tab only. "Ieșire" clears it |
| `lc.demo.v3` | localStorage | Static mode cases |

Every read and write is wrapped in try/catch. The pages work with storage blocked.

## Degrading when the server is older or missing
- `/api/catalog` missing → `LC_CATALOG` from `data.js`.
- Reply without `offer` → an offer guessed from the domain (never for sensitive cases). `offer: null` → no offer.
- Reply without `next_action`/`deadline` → first step / the "Termen:" step.
- `/api/cases/<id>/accept` 404 → a plain service request (`POST /api/cases`) carrying the case number.
- `/api/me` 404 → login hidden. Static mode: no login, no reminders, no price editor.

## Chat states (index § Întrebați)

- **Idle**: composer with the "Trimite" button. Enter sends and Shift+Enter adds a new line.
- **Waiting** (remote): a dashed bubble shows "Analizez întrebarea". It changes to "Verific sursele" at 8 s and "Încă lucrez" at 25 s. The send button becomes "Oprește". "Anulează" in the bubble or Escape cancels. The request times out at 90 s. A screen-reader status line announces the start and the result.
- **Cancelled**: the question goes back into the field and a note says "Oprit".
- **Error**: an inline note with "Încearcă din nou". The retry resends the same question with no duplicate user message. 429 shows the server's message without a retry.
- **No double send**: while a request is busy, sending is blocked and the quick chips are disabled.
- **AI answer**: labelled "Generat de AI · nevalidat". Each source sits on its own line with a "neverificată" badge and one footnote explaining it.
- **Validated**: green, with "✓ Validat de consultant". It shows the date, the note "Verificat și asumat de consultant" and a link to the account.
- Messages live in `role="log"`. The waiting text is `aria-hidden`; the status goes through `#chatLive`.

## Account and cabinet states (remote)

- **Loading**: "Se încarcă…" in the panels.
- **Unreachable before the first load**: "Serverul nu răspunde" with "Reîncearcă".
- **Unreachable later**: a red banner with "Reîncearcă acum". The data shown may be old.
- **Empty**: the account says "Încă nu aveți solicitări" and offers "Pune o întrebare". The cabinet says "Nimic de revizuit".
- **Validated case (account)**: the answer, its sources, "Tipărește sau salvează PDF" (print stylesheet: only the case), "Descarcă .txt", and "Ce urmează" (follow-up question or service).
- **Admin login**: the key field with "Arată"/"Ascunde". Errors are `role="alert"`: wrong key, server down, expired key. Until login, only the key panel shows. "Ieșire" logs out.
- A re-render keeps the focused field and its cursor, so a poll does not interrupt the consultant mid-typing.

## Tests

Playwright suite (Chrome, headless), in the session scratchpad: `…/scratchpad/pw/suite.js` (env `LC_R`, `LC_S`, `LC_DATA` override the servers and the data folder).

    # remote: server on 8421
    cd ~/Desktop/legalconsult/server && .venv/bin/python server.py
    # static: plain file server on 8420
    cd ~/Desktop/legalconsult/site && python3 -m http.server 8430 --bind 127.0.0.1   # LC_S=http://127.0.0.1:8430
    # run
    node suite.js all        # or: remote | static
    node e2e.js              # the original end-to-end: chat → admin validate → chat → account

The suite checks the following:
- Every page at 1280, 390 and 360: no horizontal scroll, title, description, noindex and lang.
- Contrast AA on all visible text, and accessible names.
- The chat: waiting text, cancel, Escape, error, retry, no double send, restore after reload.
- Admin login: show/hide, wrong key, focus survives a poll, logout.
- The validated answer in chat and in the account; the print view.
- Empty and unreachable states.
- Reduced motion and focus after send.
- The static demo.
- No console errors. The resource errors the suite causes on purpose are counted separately.

Screenshots go to `…/scratchpad/shots/`.
