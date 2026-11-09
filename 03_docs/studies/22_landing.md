# 22 — Landing composition study (2026-11-06)

Read-only on the project. No Recraft. Prototypes: `landing/a`, `landing/b`, `landing/c`. Shots: `landing/shots_*`, sheets `landing/iter2.jpg`, `iter2_390.jpg`, `iter3.jpg`.
All keep: white ground, stairs, lamp, his glass, olive block with mark + name + menu (the version he asked back), both marbles, PDF wording only.

## Ranking

| # | Prototype | Idea | Verdict |
|---|---|---|---|
| 1 | **A Glass tower** | Glass is the INTERIOR of the stair building. Clipped to the stair outline, strongest at the lamp, dissolving outward | Only one that stops being a trace. Lines, glass and lamp become one object. Holds on phone and 1920 |
| 2 | B Olive room | Olive is a full-height reception room, the question is asked inside it; lines turn white crossing it | Strongest hierarchy for the form. Glass is still the feathered band, so the middle stays a trace |
| 3 | C Axis type | Title flanks the lamp; building moves down | Reads broken: title split mid-phrase, hero taller, ask box loses the title. Reject |

Best combination to test: A's tower + B's white lines if olive ever overlaps stairs. Not built.

## Art-director critique, by round

Round 1. A: tower works at once, but slab's right side is a flat cut and showed mid-page. Second marble's top is a flat cut too. B: slab flat edge visible on olive; strip collided with the lead text. C: title ran into the olive block, marbles piled together.
Round 2. Both marbles have ONE flat side, so that side must always sit on a page edge or hero bottom. Slab: right page edge. Strip: flipped, rising from bottom left, top faded. Fixed in all three. Tower's grey lines washed out on pale glass: black beyond x585, grey only near the dark core.
Round 3. Full-page checks. A's olive "Cum funcționează" panel was an empty slab; now hugs its text (`align-self:start`, not re-shot). C title fitted, still weakest.

Open flaws in A:
- Marbles are 277x432 and 189x683: soft at 1920. Needs a larger source or upscale. Upload is his call.
- Orange flecks in the left glass come from the shader lava edges; reads as sparks. Keep or tone down: his eye.
- Brick mirroring repeats visibly on the wide left side at 1920.
- Hero top left is quiet with the brand now in olive. Deliberate.
- The header row while scrolling crosses cloud pages (seen in `shots_a_cloud.png`, normal fixed header).

## Deltas against current `site/`

Exact files to port: `landing/common.css`, `landing/common.js`, `landing/a/v.css`, `landing/a/v.js`, and the two edits below.

`index.html`
- Hero form: replace with labelled field, see `HERO` in `landing/build.py`. `.ask-row` holds textarea + button; helper `#heroHelp`: „Răspunde agentul AI, cu indicarea surselor normative.”
- `#q`: wrap in `.field`, helper „Agentul poate solicita clarificări.”
- Load `common.css`, `v.css` after `lc.css`; `common.js`, `v.js` after `lc.js`, BEFORE `glass.js`.

`assets/glass.js`
- `tile()`: `vec2 tile(vec2 q){float d=q.x-.5;float a=abs(d)*pw/144.;float tt=1.-abs(mod(a,2.)-1.);return vec2(.5+sign(d)*.5*tt,abs(mod(q.y*rep,2.)-1.));}` mirrors each half outward, so the split stays on the axis.
- Alpha: `float fe=mix(.14,1.,smoothstep(.34,.03,abs(v.x-.5)));`
- `brickH`: `p=>288*1037/864` keeps brick size at the wider pane.

`assets/lc.js` (done by `v.js`): `glass.x=300, w=840, opacity=1`, `stacked` same. Slab and strip move after `#over` so lines pass BEHIND marble. Olive moves first in `.stage`.

CSS key points (`a/v.css`, `common.css`)
- Hero locked to `aspect-ratio:1440/900` above 1080px: layers stay registered, no slice crop.
- `#glass{clip-path:polygon(...)}`: 28 points from his stair coordinates +13.5, pane x300 w840.
- Olive holds mark, name, menu at top; menu returns to a row on scroll. Phone: olive bar.
- Olive thread: `Cum funcționează` is an olive room bleeding to the right edge.
- Marble fragment closes the corridor at the right page edge.

Fields (`common.css`, `common.js`)
- Visible label above, 52px min height, 1.5px grey border, 4px radius, hover black, focus orange border + 3px soft ring, invalid bright orange + ring + `role=alert` message linked by `aria-describedby`.
- Solid orange primary button, 52px; replaces double-line buttons inside forms. All controls measured at 44px or more.
- Custom select arrow. Fields go single column; button full width on phones.
- Error text „Scrieți întrebarea.” is the site's own existing assistant wording.

## Verified
- 1440, 390: no overflow, no JS errors in all three. A also at 1920 (not measured for overflow; viewed).
- A: empty submit shows error; typed Enter reaches the assistant. Static demo only, not the API server.
- Reduced motion and WebGL-off for A NOT tested: `raster()` in glass.js does not use the polygon or mirrored tile. Must be handled when ported.
- Real phones and iOS untested. Clip-path on canvas with multiply on iOS unknown.
- Cloud pages unchanged here; texture and box cloud are outside this study.
