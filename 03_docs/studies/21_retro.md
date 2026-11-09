# 21 · Retro texture study (Clockwork-era feel, serious 70s legal print)

Scope: period feel only. Nothing from the film's poster, logo, characters or stills. Text prompts + palette only; no file of Gelu's was uploaded.
Board: retro/board.html · retro/board_1440.png · retro/board_390.png · retro/dir_A|B|C|D.png · retro/dir_A|B|C_390.png · contact sheets retro/sheet1.jpg, sheet2.jpg
No horizontal overflow at 390 (scrollWidth 390).

## What the period gives us
- 1971 print: flat inks, hard edges, coarse halftone, slight misregistration (keep 1–2px, more reads as a filter). Riso is not offset; do not chase that look.
- The film's violence, translated: a cut, not a splatter. One sharp edge against a calm field.
- Interior language: Korova set was John Barry's production design, furniture after Allen Jones. Poster: Philip Castle art, Bill Gold layout. Named so we stay away from them.
- 70s supergraphics: big flat bands across architecture. Close to his 'pure color vector'.
- Serious side: law reports bound in buckram; marbled endpapers are a genuine law-book tradition; ruled ledgers; annual-report restraint.

## Layer map
| Layer | Treatment | Why |
|---|---|---|
| Orange field | ink tile, soft-light | Reads as printed ink, not flat CSS. No specks. |
| Olive block | buckram tile, soft-light | Law-report binding. White on olive 11.27:1, unaffected in practice. |
| Box cloud fill | gouache, multiply on white | This is 'cloud smoothness = texture'. Shape stays the old box cloud. |
| Flare / lava-to-cloud join | black halftone falloff | Best transition found. |
| Section join | razor edge, once per page | The only violent note. |
| Buttons | no texture; 7px double rule | Must stay legible and tappable. |
| Section grounds | white, no texture | Rest area. Texture on every surface stops being serious. |

## Ranking
### 1. B · Guașă (recommended base)
Payload ≈ 75K over the wire (razor counted gzipped).
| Layer | File | Size | CSS |
|---|---|---|---|
| Field | retro/tex/tile_ink.webp | 4,226 B | `background:#C65C29 url(tile_ink.webp) 0 0/512px;background-blend-mode:soft-light` |
| Olive | retro/tex/tile_buckram.webp | 36,906 B | `background:#3A3C2D url(tile_buckram.webp) 0 0/256px;background-blend-mode:soft-light` |
| Cloud | retro/tex/cloud_gouache.webp | 8,850 B | `background-color:#fff;background-image:url(cloud_gouache.webp);background-size:cover;background-blend-mode:multiply` |
| Razor | retro/tex/razor.svg | 68,735 B (27,226 gz) | `background:url(razor.svg) center top/100% 100% no-repeat;transform:scaleY(-1);opacity:.92;height:230px` |
Blend opacity is 100% on field, olive and cloud: strength is baked in (cloud levels lifted to 80–88%). Razor .92.

### 2. A · Registru (most serious)
Same field and olive. Cloud: retro/tex/cloud_marble.webp 9,496 B, same multiply CSS. Divider: retro/tex/linetint.webp 45,264 B, `background:#3A3C2D url(linetint.webp) 0 0/768px 192px;background-blend-mode:overlay;height:64px`. Line tint reads slightly like wood grain: thin divider only, or drop it. ≈ 96K with the divider, ≈ 51K without.

### 3. C · Print 71
Same field and olive. Halftone: retro/tex/halftone_mask.webp 23,502 B, `background:#0C0805;mask:url(halftone_mask.webp) center top/480px 720px repeat-x;height:720px` (add -webkit-mask). Ledger cloud retro/tex/cloud_ledger.webp 3,072 B, nearly invisible. Op wave retro/tex/opwave.svg 22,943 B (6,635 gz), `center/cover no-repeat`: too loud, reads as warning tape; skip, or accent at most. ≈ 68K without op wave.

### 4th · D · Flux
retro/tex/flow.svg 7,426 B (2,786 gz), `#fff url(flow.svg) center/cover no-repeat;height:260px`. Fits 'pure color vector' and 'childish'. Weak on retro, hard join with the field.

### Suggested stack
B base + C's halftone in the flare/lava-to-cloud join + razor once. ≈ 99K. Marble held as a second cloud if he wants it. On phones, cut halftone height to about 420px; not tested at that height.

## Rejected
a offset (white pinholes read as stars, forbidden) · b screen (brush edge, not a field) · e line tint orange (pink, weak) · h toothy paper (blue-grey crumple) · l lacquer (no use) · g laid paper raw (grey, ruled) · u rust flat (blotchy bands) · j letterpress (too heavy) · mirrored halftone (converging chevron/mandala, sacred-geometry risk; also a visible centre seam).

## Flags
- His ruling 'remove the grain texture i will comeback to the retro style later with my own input' was deferred. The current order reopens texture, so everything stays low and speck-free. His call whether this counts as his input.
- Orange on white 4.23:1 fails 4.5 for small text. Fine for headings; darken small labels. Black on orange 4.72, white on olive 11.27, green on white 6.92.
- Provenance: all textures are Recraft AI output, except halftone_mask.webp, which is script-made (retro/halftone.py), and none are his hand. Record this before any ships.
- Halftone last dot row ends slightly abruptly on orange. Minor.
- Tile repeat tested on the board at 1440 and 390 only. Not tested on a real phone.

## Research gaps
Sources gave little on op art in the film itself, no period specs for 70s screen angles, nothing firm on paper stock. Treat those as craft judgment, not fact.

## Sources
framerated.co.uk/clockwork-orange-1971 · visualarts.britishcouncil.org/collection/artists/castle-philip-1943 · retrosupply.co tutorials · blogs.loc.gov/law/2016/11/marbled-paper-in-law-books-pic-of-the-week/ · wildy.com (Law Reports buckram) · designreviewed.com/format/annual-report/ · anothermag.com/design-living/7357/really-super-graphics · Boston Globe obituary of Barbara Stauffacher Solomon

## Recraft log
24 calls, 1,040 units of the 3,000 cap, 8,916 left. 22 × recraftv4 (40) + 2 × recraftv4_vector (80). Per-call prompts: retro/log.jsonl. Studies: retro/raw/.
