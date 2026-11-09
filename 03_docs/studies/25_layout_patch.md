# Page 1 layout patch, hero to flare. 2026-11-07

Recommended: layout A. Runner-up: B (`out/alt_b/`). `site/` not touched. lc.css, lc.js, glass.js, stairs.js, store.js not edited.

## Apply
1. Copy `out/assets/layout.css`, `out/assets/layout.js` to `site/assets/`.
2. Copy `out/img/marble_black_slab.png`, `marble_black_strip.png` to `site/img/`.
3. Replace `site/index.html` with `out/index.html`, or port the deltas below if the lamp patch also edits it. It adds one stylesheet after lc.css and one script after lc.js, before glass.js.

## index.html deltas
- `.olive`: mark + name + 5 links. `Tarife` left the block, see Decisions 1.
- `#heroAsk` moved out of `.hero-copy`, now a sibling. Labelled field, helper `#heroHelp`.
- `.lane` header of Servicii removed; `.sec-head` is now the first cell of `.rooms`.
- `.room` rebuilt: number, title, body, arrow. `#cum` rebuilt. New link `.more`.
- `#q`, `#ddesc`, `#dmail` wrapped in `.field`. Help `#qHelp`.
- `#flare` viewBox `0 0 1440 900` -> `0 250 1440 560`.
- All form ids kept, checked at load. lc.js wiring untouched.

## Lamp slot (for the lamp agent)
`--slot` in layout.css. x570-870 at 1440 (300px, the glass pane's width), 400 at 1920, 180 from 1081-1320. Nothing on page 1 enters it above 1080 except the flare. Below 1080 opaque boxes and the marble floor sit in front of the lamp, the existing phone rule.
Flare: CSS only (`aspect-ratio`, `margin-top:-250u`) plus the viewBox. If the lamp changes the neck from y340 or the flood shape, recheck the marble clearance.

## What was built
- Olive: measured 1098,0,342x369 at 1440. Flat #3A3C2D, mark 81x108, 26/1.45, buckram removed. Scales with width, as pre_blend did. Phone: in-flow band, 44px links.
- Hero A: title free at 58, question box on his 9px grid, top on his y432 line, under the olive block. Hero locked to 1440/900 above 1080, so layers stay registered. Stairs data unchanged.
- Servicii: refs spec. Flat hairline cells, black lead cell, hover inverts. 2x2 either side of the lamp, not three across: four services and a lamp.
- Cum: Termenele stack in white: heading box, ruled list, small link box.
- Trust: code-block hairlines, full bleed, broken at the slot. Separation only.
- Marbles: PNG at native 277x432, 189x683, measured. Right of the lamp, slab top 0, strip dropped 108, gap 24. Ragged bottoms.
- Dead gap: flare pulled under Cum. Flare section 720 -> 560 at 1440.
- Header: solid olive; hidden until the olive block leaves; on cloud pages hides on scroll down, returns on scroll up. Applied to the whole header.
- Fields: refs spec. Label above, 56px, olive edge, 2px orange focus, 2px orange error border plus message under the field, black full-width submit. Words are the site's own.

## Text not in current site/
- „Răspunde asistentul AI. Consultantul validează.”: pre_blend copy.
- „Răspunsuri juridice argumentate, cu indicarea surselor normative.”: PDF §3 (replaces [—] on Juridic).
- „Agentul poate solicita clarificări.”: built from PDF §3, not verbatim.
- „Asistentul AI →”: site heading. e-fiscal body stays [—].
- B only: „e-fiscal / juridic”, pre_blend.

## Deviations from refs spec
- Steps in columns 1-5, not 1-6: 1-6 ends at x708, inside the lamp. Art moved to columns 8-12 for the same reason.
- Phone art: strip left, slab right, nested (760px tall), not slab then strip (1115px). Spec order cannot clear each other shorter. Flat cut of slab sits on the page edge.
- Numbers 40px, not 24, for presence. Allowed by contrast.
- Cards hold no preview thumbnails. Tried in rounds 1-3, dropped: spec says number, title, body, arrow.
- Form fields not made two-up: only one field per `.pair`.

## Rounds
1. Thumbnail cards, art left. A hero beat B at once. Sheets looked empty; strip touched the slot.
2. Shorter thumbs, flare pulled up, ask on y432. Flat cuts of the marbles read as errors in mid-air.
3. Seated cuts on hairlines. Tidy, kept in B only: spec bans rules near the art.
4. Refs arrived: rebuilt to spec. Final: title span fix.

## Decisions for him
1. `Tarife` does not fit the exact 369 block at 26px. It stays in the scroll header and drawer. Keep exact, or grow the block to 407?
2. Marble flat cuts float in A, per spec. B seats them on hairlines. His eye.
3. Black submit replaces orange, per spec. Orange focus uses his #C65C29.

## Verified (Playwright Chromium, 1440, 1920, 390, 360)
No overflow, no JS errors, A and B. Marbles at native size. All controls 44px+ except below. Empty submit errors, Enter and button send to the assistant, request form reaches a receipt (static store). Reduced motion: forms work. Header states measured at 1440, 390 in round 3, before the refs rebuild; layout.js header code unchanged since.

## Not verified
- Real phones, iOS, Safari, retina. Marbles are soft at 2x: the source is small.
- Live API server. Windows and Android fonts: none load, every measure shifts.
- Merge with the lamp patch. Lamp width beyond the glass pane.
- Marble clearance from the flood: viewed at four widths, not measured.
- WebGL-off fallback, not retested.
- 1081-1250: A shot at 1100, numbers read, image not opened. B clips the slab off the left below about 1180: fix before using B.

## Known limits
- Olive links are 38px pitch at 1440 (the exact block). 44px+ on phone and at 1920.
- Footer links under 44px, page 2, not in scope.
- Hard bottom end of the glass under the trust row is lamp work, seen at all desktop widths.
