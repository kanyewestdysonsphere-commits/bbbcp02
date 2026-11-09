# 04 — Front-end audit, site/ vs lineage (2026-11-06)

Read-only. No project file changed. Shots: scratchpad/shots/ site_1440, site_390, v1_1440, v1_390 (.jpg).
Origin labels: BRIEF = Concept PDF · HIS = his message · AI = written by Claude/agents.
Key provenance fact: the "business frame" came from his question on 2026-11-05 15:25 ("four brief answers … how to frame how to build a business for a law firm for users with no experience or financial resources"). Claude wrote the answers. He said "add this in the brand doc" (11-06 12:59). So it is AI text he let into the doc, not his writing. Every line of site copy below that derives from it is AI.

## 1. Text

### Whole-site verdict
No sentence on site/ is his. Only ideas trace to BRIEF or to his "both countries clients both all three" (11-05 12:50) and "main goal e-fiscal" (memory; quote not re-found in the Nov 5-6 messages I pulled).

### index.html
| Text | Origin | Flag |
|---|---|---|
| H1 „Nu sunteți singur în fața statului.” + title, footer on all pages | AI (§3b answer) | Fear-selling line; not in BRIEF; not his sentence |
| „Taxe și declarații · Moldova și România” | AI wording; scope HIS | BRIEF says law of Moldova only, law firm. Legal is gone from the page |
| „Întrebați gratuit despre taxe…” / „Întreabă gratuit” ×everywhere | AI | "Free" not in BRIEF. BRIEF says online payment |
| Gratuit · fără cont | AI | BRIEF: registration, history. No-account path is AI (research doc) |
| „Fiecare răspuns arată articolul din lege.” | AI | FALSE CLAIM. No-source answers exist; KB sources are unverified drafts |
| „Când lucrează un om, vedeți prețul înainte. Nu plătiți la oră.” | AI | Business promise nobody decided. Prices are all [—] |
| „Trei pași. Știți mereu ce urmează.” + 3 steps | AI | Structure from v1 stair (4 steps, closer to BRIEF) |
| „Asistentul AI răspunde în câteva secunde.” | AI | UNTRUE today: AI off, no API key, simulated |
| „Legea o explicăm gratuit. Plătiți doar actul.” | AI (responsa line) | Slogan |
| „Gratuit, mereu” | AI | Permanent promise, unapproved |
| „Ce înseamnă o scrisoare de la fisc” etc. | AI | |
| „Un termen cunoscut nu mai sperie.” | AI | Copywriter aphorism |
| „Răspunsul e gratuit… Un consultant îl verifică, dacă cereți.” | AI | Free check = open decision 4, stated as fact |
| Labels „Generat de AI · nevalidat”, „Validat de consultant” | BRIEF §5 idea, AI wording | KEEP (required) |
| „Asistentul nu e avocat” | AI, supports BRIEF §5 | Keep the idea; wording for consultant |
| FAQ „Ce întreabă oamenii” (6) | AI | Nobody asked; invented. „Depuneți declarația în locul meu? Da” = promised service, unconfirmed |
| „Cine vede ce scriu? Doar dvs. și consultantul.” | AI | FALSE as written: text goes to Anthropic per confidentialitate §3 |
| „Nu plătiți nimic pe site acum.” | AI | Contradicts BRIEF (online payment); payments not built |
| Footer „Prototip, conținut provizoriu.” | AI | Honest; keep until launch |
| „+373 [—]”, „[e-mail]” | placeholders | fine |

### preturi.html
All AI. „Patru reguli / Ce promitem”, „Plata după confirmare”, 4-step flow: AI. 13-item catalogue (data.js, catalog.json): AI-invented product list, incl. D300/D101/TVA12/VEN12, contabilitate lunară, împuternicire. 11 prices [—] (fine, no fake numbers). „Vă trimitem recipisa”, „Configurăm accesul…”: service promises the consultant never confirmed.

### termene.html
All AI. 11 dates from KB, labelled „în curs de verificare”. UNVERIFIED LEGAL DATA, shown live with countdowns: TVA12 25th, IPC21 25th, chirie 7 % / 25th, VEN12 25 Mar, CET18 30 Apr, D300, D112, D100, D212 25 May, D101 25 Jun, e-Factura 5 working days. „Consultantul vă spune ce penalități pot fi și cum le reduceți” = implied outcome. „Fiecare zi contează.” = fear copy.

### confidentialitate.html / termeni.html
All AI, marked „Ciornă”. Unverified law: Legea 195/2024 replacing 133/2011 „din 23.08.2026”; art. 6(1)(b) GDPR; CNPDCP, ANSPDCP. Invented commitments: „Răspundem în cel mult 30 de zile”, „Răspundem de depunerea la timp”, „Nu vindem și nu închiriem date”, „Pagina nu încarcă nimic de la terți”. Names Anthropic (true to code; a vendor decision he has not ruled on). Needs lawyer regardless.

### cont.html / admin.html
Structure = BRIEF §2 and §4 (history, tracking, review queue, autonomy levels, KB, rules, clients/payments). Most faithful pages. AI additions: „Prețuri (catalog)” panel, „Afișat · cerut (30 zile)” stats, „Fără cont / Cazurile stau în acest browser”, demo rows. „Încasat luna aceasta — MDL” has no payment system behind it.

### 404
AI, harmless.

### Fake numbers
None as prices/stats. Counters are „—”/[—]. Good. Only risk numbers are the deadlines and „30 de zile”.

## 2. Visuals

### From his work (keep)
| Element | Source |
|---|---|
| Double-line stairs, 57 rects | Untitled-5 vector, identical set in v1 and site/ (checked by script) |
| CORIDOR label | Untitled-5 |
| Orange lava spine, centred | his sketches/memory; symmetry = his ruling (11-05 13:35) |
| Marble as background, blended into black, low opacity | HIS 11-05 10:07, 10:18 |
| Flare → orange field, white pages | his page 2 |
| Whipped-paint cloud edge, symmetric | HIS 11-05 10:07 + his ref image |
| Palette night/cream/orange/green | sketches/memory; hexes picked in AI builds |
| Logo skeleton | LOGO MVP sketch; the drawn SVGs are AI pen-simulation. Sketch: no double ring required; check vs pixels |

### Lost from his work
- RECEPTIE room (blueprint names it, top right). Gone from site/ (v1 had „Recepție” plaque).
- Tondi / statues (pilos, bull cup): he confirmed them as sculptures 11-04; dropped in v3 ("no statues") by the AI during simplification. img/ still has them. Check his ruling before restoring: v3 simplification followed "too complicated".
- Rooms off the corridor: 4 cabinets in v1 → 2 boxes.
- Black cracked marble tower clip: replaced by procedural SVG noise veins (AI).
- Green as a colour of page 1 (memory lists black/orange/green).
- Legal: Imobiliare/Contracte/Civil/Muncă/Familie areas removed.
- Document request form (BRIEF §1, §3): replaced by catalogue form.
- Consultație, „de durată” (BRIEF §1): consultatie is a catalogue row only.

### AI inventions on screen
- GLASS BLOCK band (glass.js): biggest invention. Procedural; his PSD was a study, placement undecided, yet it fills a full-width band and looks like a stock tile texture. Also the loudest element on the page.
- Deadline cards with day/month badges and countdown pills.
- Three-column trust bar under hero (Gratuit / Cu sursa / Preț fix).
- Boxed filter chips (Moldova/România/Firmă/Persoană).
- „Ce urmează” next-step bar in chat.
- „§ 1 / § 2 / § 3” section numbers, „Cabinet 01” plaques.
- Splatter droplets around clouds (lc.js:138): no source, reads as speckle.
- Fonts: American Typewriter/Marion placeholders; system mono uppercase labels everywhere are an AI habit, type is deferred by him.
- FAQ accordion.
- backdrop blur header.

### Forbidden slop present (his list: pill badges, rounded icon cards, gold eyebrow labels, icon trust bars, generic SaaS layouts)
| Pattern | Where |
|---|---|
| Pill-style badges | GRATUIT / PREȚ FIX tags in steps, day-count tags, „Gratuit · fără cont” |
| Eyebrow labels | `.plaque`, `.kicker` (orange, tracked mono caps) on every section |
| Trust bar | row under hero (no icons, same pattern) |
| Generic SaaS layout | hero + trust row + 3 steps + 2 plans + FAQ + 4-col footer |
| Card grid | Cabinet 01/02, deadlines |
| Rounded icon cards | none. Radius 2px |
Rule breaks: no planets/stars/sacred geometry/grain found. Green dot in chat header (`.chat-top .dot`, lc.css:244) breaks "green only for Validat".

## 3. Closest to his blueprint

**archive/site_v1_building** is closest: RECEPTIE, tondi, marble-clipped tower, 4 cabinets on the corridor, 4-step stair, doc form, scalloped flat cloud (his 11-04 confirmation), BRIEF copy („Birou juridic digital”, „dreptul Republicii Moldova”). Caveats: he called it "too complicated… screw the old one" on 11-04; it has horizontal overflow (page 1880 wide at 1440, 574 at 390); spine is off-axis and asymmetric. MVP_v1 / v3_pre_agents = the version after his "v1 look, simplified" request, the last one he reacted to with "goood" (11-05 10:07). Best base: v1 structure + the two rulings of 11-05 from current code.

The two protos (site_proto.html, Studio proto) are the same page1→page2 study; the root copy is the later one. legalconsult_thinner.html: slender version C, never ruled on. corners.html, line_weights.html: checks of the vector; data only.

### Reusable
| Take | From | Why |
|---|---|---|
| stairs.js (57 rects) | either, identical | his geometry. v1 header comment records his edit; keep it |
| spine(), defs() goo, AXIS/SHIFT | site/assets/lc.js:36-66 | symmetry fix he demanded |
| TOWER polygon + clip | lc.js:72 / v1 lc.js:53 | his outline; v1 clips black marble slab |
| marble as bg, mask fade | lc.js:74-77; img/marble_*.  Use the raster or veins, his call | HIS 11-05 |
| flare | lc.js:98 | seamless root |
| paintEdge() cloud, without splatter (lc.js:138) | lc.js:108-137 | his symmetric request |
| phone fit() viewBox | lc.js:92 | |
| tondi + statue jpgs, 4 cabinets, 4-step stair, doc form markup | v1 index.html, img/ | blueprint rooms, BRIEF flows |
| v1 copy | v1 index.html | closest to BRIEF; re-edit to e-fiscal scope |
| cont/admin structure, store.js contract | site/ | BRIEF §2, §4 |
Drop: glass.js, data.js deadlines + catalogue UI, termene.html, preturi.html promises, FAQ, trust bar, plaques/kickers, splatter.
