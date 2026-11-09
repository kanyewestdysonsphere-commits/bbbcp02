# Texture patch · 2026-11-07

Not applied to `site/`. Tested on a copy at 1440, 1920 and 390 (Chromium). No horizontal overflow at any of the three.
Copy `out/*.webp` into `site/img/`, then make the edits below.

## Picks
| Layer | Pick | File | Size | Px |
|---|---|---|---|---|
| Marble | m12 line drawing, flipped, rebuilt as hairlines | `veins_hairline.webp` | 126,696 B | 2560x2368 |
| Cloud | 1 aquatint | `cloud_aquatint.webp` | 59,368 B | 1600² |
| Cloud | 2 brayer | `cloud_brayer.webp` | 51,480 B | 1600² |
| Cloud | 3 roller | `cloud_roller.webp` | 59,730 B | 1600² |
| Orange field | offset ink, seamless | `field_ink.webp` | 48,692 B | 512² |
| Olive | litho ink, seamless | `olive_ink.webp` | 12,540 B | 512² |
| Flare | 45° screen, script-made | `halftone_flare.webp` | 57,214 B | 1920x1120 |

## Ranking
**Marble (22 calls: 20 trials, 2 probes).** 1 m12 web. 2 m17 (empty top, thicket low; thicket lands on the Servicii row and fights it). 3 m18 (one long fissure, too close to the lamp). Rejected: m03, m15 (cells read as lace or foam), m02, m06 (one heavy gesture), m05, m09 (stripes), m16 (contour lines), pro mp1, mp2 (250 units each, double-lined or scribbled knots: worse than the 40-unit model).
Raw trials were too heavy: same weight as the blueprint rules, so they competed. The pick is rebuilt on its centrelines, about 0.6–1.5 CSS px at 1440, with tapers and breaks. Ink is neutral black, never a grey tint; old file was soft and diagonal. 94.7% of pixels are exactly 255.

**Cloud.** 1 aquatint: fine bitten tone, calmest under text, its veining echoes the marble. It reads faintly leaf-like: his call. 2 brayer: most print-shop, but its streaks run parallel to text lines. 3 roller: strongest retro, too loud behind forms; use only on short clouds. All are one neutral bone ink (60% #B77430, 40% #3A3C2D). Pure ochre went flesh-pink, so it was dropped.

**Field, olive.** field_ink beat the squeegee (visible scratches). olive litho beat the cloth (same as the current buckram) and the squeegee (scratches). Olive amplitude was halved after it looked blotchy at full strength.

## Contrast (measured, darkest 0.5% of cloud pixels)
| Pair | Aquatint | Brayer | Roller |
|---|---|---|---|
| #0C0805 body | 15.01 | 14.84 | 14.99 |
| #3A3C2D small labels | 8.47 | 8.38 | 8.46 |
| #C65C29 large headings only | 3.18 | 3.15 | 3.18 |

Small orange labels were 4.23 on white and about 3.2 on these clouds. Fix stays in palette: black on a #F7931E strip, 8.69:1. Form labels go olive. Black on #C65C29 4.72, so footer goes black.

## Edits
### `site/assets/lc.js`, one line. `cloudPath()` is not touched (diffed identical to pre_blend)
```js
const im=el('image',{href:'img/cloud_aquatint.webp',preserveAspectRatio:'xMidYMid slice'},pat);
```
Blend: none needed; the file is the final colour, opacity 100%.

### `site/assets/lc.css`, replace in place
```css
/* .veins: multiply, opacity 1 (was .72), cover so it spans every width, fade later */
.veins{position:absolute;top:0;left:0;right:0;height:1300px;background:url(../img/veins_hairline.webp) center top/cover no-repeat;opacity:1;mix-blend-mode:multiply;pointer-events:none;-webkit-mask-image:linear-gradient(#000 88%,transparent);mask-image:linear-gradient(#000 88%,transparent)}
```
In `.platform`: `url(../img/tile_ink.webp) 0 0/512px` becomes `url(../img/field_ink.webp) 0 0/512px`. Keep `background-blend-mode:soft-light`, opacity 100%.
In `.olive`: `url(../img/tile_buckram.webp) 0 0/256px` becomes `url(../img/olive_ink.webp) 0 0/512px`. Keep soft-light, opacity 100%.

### `site/assets/lc.css`, append at the very end
```css
/* the headline keeps the veins off its text; they pass around it */
.corridor .sec-head{position:relative;background:#fff;box-shadow:0 0 22px 16px #fff}
/* small labels: black on hot orange strip, 8.69:1 */
.kicker,.plaque{display:inline-block;background:#F7931E;color:var(--black);padding:2px 9px 3px;font-size:16px}
.cloud{--o:var(--olive)}
.cloud .kicker{color:var(--black)}
.cloud h2,.cloud h3{color:var(--orange)}
.cloud input,.cloud select,.cloud textarea,.cloud .rows td{border-color:var(--orange)}
.cloud .btn{color:var(--black);border-color:var(--orange)}
.cloud .tag{color:var(--black);border-bottom-color:var(--orange)}
.cloud .tag.ok{color:var(--olive);border-bottom-color:var(--olive)}
.foot,.foot a{color:var(--black)}
/* same ink over the flood, so flare and field meet with no seam. Soft-light leaves the white sky white */
.flare::after{content:"";position:absolute;inset:0;background:url(../img/field_ink.webp) 0 100%/512px;mix-blend-mode:soft-light;pointer-events:none}
/* halftone: black plate, second hot plate out of register by 1.5px,1px */
.shaft+.platform::before{height:560px;background:url(../img/halftone_flare.webp) center top/960px 560px repeat-x;-webkit-mask:none;mask:none;filter:drop-shadow(1.5px 1px 0 #F7931E)}
@media (max-width:760px){.shaft+.platform::before{height:373px;background-size:640px 373px}}
```

## Halftone notes
Fast rise, long tail, peak coverage 47%, so no inverted pinholes form (star risk). Pitch 14 CSS px at 45°, about 9.3 on phones. Band drifts slowly and repeats every 960px, so it is not a ruled stripe. Top and bottom rows now die out; the abrupt last row is gone. A real two-colour file came to 264 KB; drop-shadow gives the same second plate for 57 KB. A separate-angle hot screen was tried and rejected: speckle read as sparks.

## Flags
- Provenance: marble, clouds, field and olive derive from Recraft AI output, text prompts only. Halftone is script-made. None is his hand. No file of his was uploaded; no generated image was uploaded either.
- His ruling 'remove the grain texture' stands open. These are ink and plate tones, but it is his call.
- The orange strip on kicker and plaque is a visible design change, beyond a colour fix. Off-palette fallback if he rejects it: plain text in a darker orange.
- Marble scales with the page: lines are about a third heavier at 1920 than at 1440. Not tested on a real phone.
- Not fixed, outside this order: hero `Trimite` white on #C65C29 is 4.23:1 (black is 4.72). Header menu runs behind the olive block at 1440 and 1920.
- Field and olive tile repeat checked by eye in full-page shots only.

## Recraft
42 calls, 2,310 units logged of the 3,000 cap: 39 x recraftv4 (40), 3 x recraftv4_pro (250). Log: `log.jsonl`. Raw trials: `raw/`. Scripts: `scripts/`.
Account balance fell 2,350 from the 8,716 start. The extra 40 is not in this log and appeared after the last batch: likely a parallel session on the same account.
