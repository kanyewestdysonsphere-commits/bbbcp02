# 11 — Blending the previous version into the current site (2026-11-06)

Read-only study. Nothing in the project changed. Prototypes: `glass_proto/`. Shots: `blend_shots/`.
Start with `blend_shots/side_by_side_1440.jpg` (left MVP_v1, middle pre_purge, right current) and `blend_shots/mock_m2_1440.jpg` (recommended blend).

## 1. Which "previous version" he means

Two candidates. They share one grid, so the choice only matters for parts.

| Part | Take from | Why |
|---|---|---|
| Lava lamp, flare, cloud edge | `archive/pre_purge_2026-11-06/site` | Last one he saw before today. Holds the symmetric spine he asked for on 11-05 13:35 ("the svg lava lamp is assymetric to the animated lava lamp"). MVP_v1 still has the off-axis tube (x684, width 44, blobs at x699+) |
| Section order and content | `MVP_v1_2026-11-05/site` | Legal, not tax: Servicii rooms, Cum funcționează, ask, document form. Nearly the PDF's structure. Closest surviving build to "goood" (11-05 10:07; frozen 12:24 after two small style changes) |

"Old cloud" = `paintEdge()`, not the scalloped one. He rejected the scalloped version at 11-05 10:07 ("very unorthodox and assymetric"); `site_v3_before_marble_clouds` is that version. The current site's `cloudPath()` is a scallop again, which is likely why he asked to switch back.

This is my inference. He did not name a folder. Open question 3.

## 2. The old grid, measured at 1440x900

| Item | Value | Source (pre_purge) |
|---|---|---|
| Header | 68px, max 1400, absolute over hero, solid after 40px scroll | `lc.css:43,134`, `lc.js:11` |
| Page wrap | 1240 max, 28 gutter (18 at ≤760) | `lc.css:42,69,419` |
| Hero | 100svh, SVG viewBox 1440x900, `xMidYMid slice` | `lc.css:165-166` |
| Stairs | his 57 rects unchanged, `translate(13.5 0)` onto page centre. Vertical lines inside x680–730 dropped | `lc.js` building block |
| Axis | 706.5 + SHIFT 13.5 = 720 = page centre | `lc.js` `AXIS`, `SHIFT` |
| Hero copy | left 60%, top 13%, width min(560, 38%) → measured x864 y117, 547 wide | `lc.css:167` |
| Tube | 45 wide, liquid 18, walls 2.4 at ±22.5, inner 1.2 at ±15 (opacity .5) | `spine()` |
| Goo | blur 7, alpha 22 −9, composite atop | `defs()` |
| Blobs | r 5–11, on the axis, swell ×1.3, cy 9–23s, r 5–11s. 18 in hero, 8 in flare | `spine()` |
| Sections | padding 110/90 corridor, 100/120 stair; head max 640, margin-bottom 70 | `lc.css:188,193,216` |
| Rooms | 2 columns, gap 140 (the corridor runs in it), row gap 56, max 1160, even rooms +64 down, 70px connector lines | `lc.css:197-201` |
| Corridor line | 43 wide, `::before` walls + 14 wide `::after` liquid. Flat, not animated | `lc.css:194-196` |
| Steps | 64 + 1fr, max 620, offsets 0 / 16% / 32% | `lc.css:217-220` |
| Flare | 80vh, min 520; path from tube to full width, ends y700 | `lc.css:227`, `lc.js` flare path |
| Platform | padding 20/120 | `lc.css:231` |
| Cloud | max 1120, padding 76/72/70, margin-bottom 120, inset 22, amp 40 (10 and 14 on phone), R ≤90, mirrored on the centre | `lc.css:232`, `paintEdge()` |
| Breakpoints | 1080 burger, 900 app shell, 760 phone: copy above building, viewBox `250 100 940 820`, rooms one column with the spine at left | `lc.css:388,395,418` |

Measured page bands (y, height): pre_purge hero 0/900, stair 987/942, corridor 1930/847, flare 3682/720, platform 4402/1765. MVP_v1 hero 0/900, corridor 987/1111, stair 2098/734, flare 2832/720, platform 3552/2644.

Against the current site and Untitled-5: the current page is a fixed 1440/900 board (`.board`, aspect ratio), all text pinned in `cqw` units on his coordinates, no sections between hero and join, 3357 tall. Stairs share the same 57 rects, so the blend does not touch his geometry. It only shifts it 13.5 and drops his broken corridor walls. Lost as a result: his overlapping walls, and the asymmetric x706.5 axis. Those were his in Untitled-5; he ordered the old grid, so this is his call, already made.

## 3. Keep, return, drop

**Keep from current `site/`**
- Palette tokens `lc.css:3-4`. Type `lc.css:6`. Traced mark `img/mark/`.
- `lc.js` from "shared" onward: assistant, request form, context pairs.
- `store.js`, `cont.js`, `admin.js`, `cont.html`, `admin.html`, legal pages, 404, all API wiring.
- Brief text rule. Labels „Generat de AI · nevalidat”, „Validat de consultant”.

**Return from pre_purge `assets/lc.js`, colours swapped**
- `defs()`, `AXIS`, `SHIFT`, `spine()` (`:36-66`). `#140d08`→`#0C0805`, `#e8731f`→`#C65C29`/`#F15A24`, `#f39a3d`→`#F7931E`, `#efe6da`→`#B1B0B9`.
- Building block, `fit()` (`:92`), stair filter.
- Flare (`:98`), `#e8731f`→`#C65C29`.
- `paintEdge()` (`:108-137`). `#fbf7f2`→`#fff`. Ridge `#f39a3d`→`#F7931E` or dropped.

**Return from pre_purge `assets/lc.css`**: `.hero*`, `.sec-head`, `.corridor`, `.rooms`, `.room`, `.steps`, `.flare`, `.platform`, `.cloud`, the 760 block, tokens `--wrap --gutter --hdr --spine`.

**Return from MVP_v1 `index.html`**: section order, document form shape.

**Drop**
- `lc.js:12-30` `lava()`, board block, join block, `cloudPath()`. `lab()` CORIDOR in the old code too.
- `.board`, `.slot*`, `.reception`, `.join`, `assets/ground.js`, `img/board/tondo.svg` (610 KB gone).
- Texts `coridor`, `receptie`, `s-right`, `s-low`.
- Splatter `lc.js:138`. Never returns: he rejected bubbles, the audit found no source.

**His call before returning** (they are in the old layout, and they are on his "AI slop" list from 11-04): trust bar, `§` numbers, `Cabinet 0x` plaques, kickers. Plan leaves them out. Rooms and steps carry the grid without them.

## 4. Glass over the lava

Source: his PSD flat, cropped x0–640. Split sits at x320, so it lands exactly on the axis with no mirroring. Pane 288 wide (x576–864, on the 9 grid, ends where hero copy starts), 346 tall, 12 rows at 29px, his ratio undistorted.

| Option | Files | Main thread ms/s (empty base 68) | Result |
|---|---|---|---|
| A raster + `mix-blend-mode:screen` | `a.html?m=screen` | 76 | Reads as his PSD. Lava and walls show through, not refracted. No extra JS, 113 KB webp. Stairs stay visible |
| A with hard-light | `a.html` | 76 | Too dark, turns red. Reject |
| A tube-width 63 | `a.html?w=63&h=900` | ~76 | Bricks too small, reads as beads. Reject |
| B feDisplacementMap | `b.html` | 122 | Muddy, tears the lava, pane goes dark. feImage is a known Safari risk (not tested). Reject |
| C WebGL | `c.html` | 87 | Best. Lava breaks across his bricks, reads as real glass. +3.5 KB code, 197 KB textures. Opaque, hides stairs behind the pane. Blobs in the pane are not the same blobs as the SVG tube |

**Recommendation: C, with A-screen as the fallback** (no WebGL, reduced motion).

Frame times were 16.7ms for all options, also at 4× CPU throttle, so they prove nothing about phones. GPU cost was not measured, and Chromium here is headless. Test C on a real phone before trusting it. iOS Safari is untested.

Shots: `glass_ac.jpg` (A left, C right), `glass_sheet_1440.jpg`, `glass_sheet2_1440.jpg`, `glass_sheet_390.jpg`, `glass_a_full_1440.jpg` (full height).

## 5. Marble

| Option | Mock | Fit with his words |
|---|---|---|
| M1 inside the left stair tower | `mock_m1_1440.jpg` | "interior", but this is the v1 clip. He moved away from it on 11-05 |
| **M2 hero ground, fades into black, opacity .32** | `mock_m2_1440.jpg` | Literal: "make it background and blending with the black bg", "decrease opacity" |
| M3 strips at corridor page edges | `mock_m3_1440.jpg` | Untitled-4 placement, but the strip's pale swirl fights the rooms |

**Recommendation: M2**, using his slab photo instead of the procedural veins. Slab is only 277x432, stretched ~6.6×, so it is soft. He said on 11-05 he does not care about that, but a larger scan would look better. Sending it to Recraft for upscale would upload his cut-out, so that is his decision.

## 6. PDF

**Diff:** `~/Downloads/Concept New LegalConsultmd_261104_184026.pdf` no longer exists, and Spotlight finds only the Desktop copy. No byte diff possible. Comparing extracted text from both reads in this session, wording is the same, 2 pages. File size differs: 81,832 → 89,576 bytes. So the PDF brings no new requirement; what changed is its rank, it is now the basis.

Metadata: Word, created 2026-10-22, author `Enicov Vadim`. Record this in BRAND.md provenance. Whether that is the owner or the consultant is for him to say.

**Contradicts the PDF**
| PDF | Now |
|---|---|
| §1 "dreptul Republicii Moldova", only | România in `index.html:7,58,80`, `termeni.html:19`, `admin.html:46,49`, `admin.js`, `agent.py:8,29,304,317`, `web.py:385,618,646`, `kb.py:131`. KB: 16 MD, 15 RO, 2 MD+RO |
| Legal platform | KB has 33 tax entries, 0 legal. File is `fiscal.json`. "e-fiscal" appears nowhere in the PDF; it is his 11-05 word, and he confirmed equal weight today |
| Services: information, documents, consultations | Extra request types Declarație, e-Factura (`index.html:75-78`): from "all three", 11-05 |
| §2 "minimalist, profesionist" | Tension with old chrome, a reason to leave section 3's list out |

**Missing against the PDF** (from `03_stack.md` and greps today; the backend was rebuilt after that audit, so re-check each)
- §1, §2, §4 online payment. Blocked on a company.
- §3 legislation, case law, act models in the KB. Tooling exists now, content does not. Upload is plain text only.
- §5 "verificarea actualității legislației": manual stamp only, no date or expiry check.
- §4 client management as a client record; owner notifications.
- §6 cost estimate, phases, architecture proposal: `ARCHITECTURE.md` is stale.

## 7. Build plan, file by file

1. `site/index.html`: replace `.board` and `#join` with header, `.hero`, `.corridor` rooms, `.stair` steps, `.flare`, `.platform`. H1 from the PDF title. Remove four slots, `ground.js` tag.
2. `site/assets/lc.js`: swap lines above "shared" for the returned functions. Add marble ground (M2), glass (C + A).
3. `site/assets/glass.js` new: WebGL pane only, from `glass_proto/c.html`. Runs only when the hero is visible, stops on reduced motion.
4. `site/img/`: `glass.webp`, `glass.jpg`, `height.jpg` from his PSD. Keep marble. Delete `board/tondo.svg` from `site/`.
5. `site/assets/lc.css`: keep tokens, bring old blocks, delete `.board/.slot/.reception/.join`. Black is the only ground; drop `[data-ground]`.
6. Rooms: e-fiscal and Juridic side by side at equal size, then Elaborarea documentelor, Consultații personalizate. Body text from the PDF, `[—]` otherwise.
7. Steps from PDF §6 wording: AI handles first contact, consultant keeps control.
8. Scope: only after question 1. If Moldova-only: remove `RO` from selects, `agent.py` competence and enums, `kb.py`, admin stats, and take 15 RO entries out of the KB into `archive/`.
9. `BRAND.md`: PDF as basis, today's rulings with quotes, author metadata. Glass rule updated. Mark Untitled-5's axis and walls as overridden by his 11-06 order.
10. Test at 1440, 390, 360: no overflow, live chat, admin, cont on phone, real phone for WebGL.

## 8. Open, his to answer

1. **România:** he removed the text and called the PDF the basis, which says Moldova only. On 11-05 he said "both countries". Text only, or scope too? Blocks step 8.
2. **Glass "on top of":** in front of the lamp (layer), or above it on the page? The 346px cap at the top of the hero satisfies both. Full height is `glass_a_full_1440.jpg`.
3. **Previous version:** confirm the split in section 1.
4. **Lines:** orange (his sheet, "BLACK & ORANGE LINES", used in the mock) or the old pale lines? Old cream is not in his palette; `#B1B0B9` is the nearest.
5. **Trust bar, § numbers, plaques, kickers:** left out. Does "the layout" include them?
6. **Marble upscale:** upload allowed?
7. **Prices (Tarife cloud in MVP_v1):** returns only if he wants it. All values are empty.
