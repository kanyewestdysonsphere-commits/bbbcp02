# LegalConsult.md references, 2026-11-07

14 live sites, all opened at 1440x900. Each has two shots in this folder: `NAME.png` (top) and `NAME_mid.png` (scrolled).
Tags: [c] computed style read from the live DOM. [s] measured off the 1440 shot. Everything else is judgement.
Forms were looked at and measured only. Nothing was typed or submitted.
Sourcing: search surfaced BGS, Thisispaper, Stripe, Airtable, folk and Paris Review. The other eight were picked from general knowledge, then verified live.

## Main findings

1. Figma's cards are not boxes. Its pricing "cards" have no radius, no shadow and no fill. They are columns split by a 1px rule. This is the same language as his code-block grid, so one system covers both requests.
2. The cleanest hairline grid is folk's: the wrapper's background is the line colour, the gap is 1px, the cells are white. No double lines, ever.
3. Friendly comes from label wording, size and spacing, not from round corners. Stripe is friendly at 4px radius. BGS, Whitney and MoMA use no radius and still read warm.
4. Artwork asymmetry comes from unequal columns and images kept at native aspect. Nobody who does it well crops to equal tiles.
5. No strong pure tax-firm site turned up. Otto+Derr was the best found and it is weak. BGS, a tax and private-client law firm, stands in.

## Figma-like flat cards

### 1. Figma pricing: https://www.figma.com/pricing/
Shots: `22_figma_pricing`
- Good: four plans read as cards with no card chrome. Rows line up across columns, so comparing is effortless.
- Borrow: column pitch 330 [c]. 1px left rule per column, radius 0, shadow none [c]. Inner padding 0 24, row gap 24 [c]. Title 32/41.6, body 18/25.2 [c]. Row rules run across all columns, row pitch about 94 [s].
- Avoid: icon confetti, pill toggles, green banner.

### 2. Slaughter and May: https://www.slaughterandmay.com/
Shots: `19_slaughtermay`
- Good: serious firm, flat tiles, serif title with quiet body text below the tile. Left heading column plus three tiles is a good asymmetric row.
- Borrow: tile 236x250, padding 24, no border, no shadow, no radius [c]. Column pitch 268, so gap 32 [s]. Title 28.8/36, description 17/25.5 outside the tile [c]. Button 240x48, 1px border [s].
- Avoid: generic wave imagery, carousel dots, purple. The wave art is what his textures must not become.

## Hairline code-block grid

### 3. PlanetScale: https://planetscale.com/
Shots: `03_planetscale`
- Good: closest match to "code block grid". The page reads like a printed terminal. Active tab is an inverted black cell.
- Borrow: 1px #414141 across 349 edges [c]. No radius anywhere that matters [c]. Five-column table, cells 218x108 [s]. Tab cell 362x56, padding 16 0 [c]. Wrapper carries top and left rules [c]. Inverted fill for active state, not shadow. Type 16/24 [c].
- Avoid: all-mono text, ASCII diagrams, multi-colour logos. Take the structure, not the voice.

### 4. folk: https://www.folk.app/contact-sales
Shots: `08_folk_contact`
- Good: the most exact grid construction found. Also a calm underline form and full-width rules between quotes.
- Borrow: wrapper background = line colour, 1px border, gap 1px, white cells [c]. Cell 262x61 [s]. Lead cell 340 wide, padding 32 [c]. Field height 64, bottom rule 1px only, 20px type, radius 0 [c]. Form row gap 48 [c].
- Avoid: placeholder used as the only label, pill button, chat bubble.

### 5. London Review of Books: https://www.lrb.co.uk/
Shots: `13_lrb`
- Good: a newspaper grid in hairlines. Text cells separated by vertical rules, with no boxes. Best proof that the grid can look printed and not technical.
- Borrow: 1px #E0E0E0 rules [c]. Four-column pitch 325, text width 284, so inset 20 each side [c/s]. Title 30/35, byline same size in lighter tone, body 18/24.75 [c].
- Avoid: rules this pale. Our brief says black and grey lines. Avoid the cookie veil (shots are washed by it).

## Friendly professional fields

### 6. Stripe contact: https://stripe.com/contact/sales
Shots: `07_stripe_contact`
- Good: friendliest wording ("Let's get you to the right place"), two fields per step, labels beside fields, thin page rails.
- Borrow: field 336x48, 1px border, radius 4, padding 15.5 15, 16px type [c]. Label 14 w400 in a 168 column, gap 24 [c/s]. Row pitch 64 [s]. Three-step strip with a 1px underline per step [s]. Page rails 1px #E5EDF5 at x=88 and x=1352 [c/s].
- Avoid: soft blur shadow, gradient ribbon. Our cloud does that job in texture. Do not copy their wording.

### 7. Airtable contact: https://www.airtable.com/contact-sales
Shots: `09_airtable_contact`
- Good: label sits inside the box, so it stays visible and the form stays compact. Paired half-width fields.
- Borrow: field about 211x56, gap 8, radius about 8 [s]. Border 1px rgba(0,14,38,.23) [c]. Label about 12px at top left, value below [s]. Card padding 32 [s].
- Avoid: eight required fields, stacked double shadow card, chat widget, 12px labels for our older readers.

## Artwork at scale, asymmetric

### 8. Whitney: https://whitney.org/
Shots: `14_whitney`
- Good: art first, unequal pair, black 1px structure on white. The closest match to "lines black and gray on white".
- Borrow: columns 756/540, gap 48, page margin 48 [c]. 1px black rules, radius 0 [c]. Two-tone title, black then grey, 65/55.25 [c]. Buttons 48 high, 1px [s].
- Avoid: the zigzag wordmark, all-caps shouting.

### 9. MoMA: https://www.moma.org/
Shots: `15_moma`
- Good: heading column left, art field right, works keep native aspect, so the bottoms go ragged. That raggedness is the asymmetry.
- Borrow: art field 773 wide starting x=539, three columns of 226, gap 48 [c/s]. Heights vary 142-225 in one row [s]. Caption: bold name, then italic title [s]. Section rule 3px black [c]. Max width 1280 [c].
- Avoid: w900 headings, cyan accent.

### 10. Thisispaper: https://www.thisispaper.com/
Shots: `06_thisispaper`. The root redirects to a rotating article; this capture was the Add-On Project.
- Good: images run huge in a two-thirds column while text sits in the remaining third. Fact table at the end is a neat hairline ledger.
- Borrow: 2:1 split, art 959 and text 480 [s]. Images stacked with 1px gap [s]. Native image size 959x1278 [c]. Fact rows about 38 high, label plus value [s].
- Avoid: title over photo, blurred top bar, #999 body text.

## Retro serious print

### 11. The New York Review of Books: https://www.nybooks.com/
Shots: `11_nybooks`
- Good: heavy slab masthead on one dark colour band, then white pages. This is the olive header idea from his order, working on a live site.
- Borrow: full-width colour band holding name and nav, then white [s]. Lead row 300/659/300 with 1px vertical rules, 30 each side [c/s]. Three-column row pitch 480 [s]. Title 42/46 [c]. Rules 1px #ECECEC [c]. Byline in accent colour above title [s].
- Avoid: ad slots, promo bar. Do not imitate the slab masthead itself.

### 12. The Paris Review: https://www.theparisreview.org/
Shots: `10_parisreview`
- Good: black panel of stacked titles beside one large photo. Old-style serif, small caps labels, olive accent. Very close to our olive and black pairing.
- Borrow: split 710/581 [c]. Stacked rows, pitch about 95, 1px rules on black [s]. Title 24/26.4, label 11/12.1 w700 tracked 1.1px [c]. Italic kicker above title [s].
- Avoid: 13px body, ad slots.

## Legal and tax firms

### 13. Beker Guiramand & Associés: https://bgslaw.ch/
Shots: `01_bgslaw`
- Good: best law-firm reference found. Practice list is a numbered hairline table. Direct, modern, calm.
- Borrow: row 1344x115, padding 32 24, gap 32 [c]. Number, title, description, arrow at x=72, 183, 736, 1360 [s]. Title 24/24, heading 64/64 [c]. 12 columns, 24 gap, 1400 max [c]. Bottom rule 1px per row [c].
- Avoid: rgba(20,20,20,.09) rules, too faint for us. 14px grey body. Drone-film hero.

### 14. Cravath: https://www.cravath.com/
Shots: `18_cravath`
- Good: old serif set large and treated like print. Section number above heading, text indented from it.
- Borrow: heading 55/62.2 serif, label 15/20 w700 tracked 3px [c]. Number, heading, then text indented 80 [s]. Rules 1px, radius 0 [c].
- Avoid: blue glow hero, ghost type behind the title.

## Opened and rejected
Shots stay in this folder.
- Vercel: few visible hairlines, tech voice.
- Tailwind: good hairline canvas but reads as a developer tool.
- Figma home: tinted tiles only. Pricing is the better page.
- Yale Review: strong 2px rules, cut for the cap of 14. First substitute if one is needed.
- Aperture: fine, adds nothing over Whitney and Paris Review.
- Wachtell: dated carousel, oversized serif in narrow cells.
- Otto+Derr: only pure tax firm tried. Stock photos, weak type.
- Mishcon de Reya: rendered blank in the test browser, shots deleted. Not assessed.

---

# Spec: cards, grid, fields, artwork

Additive only. HANDOFF item 6: "Separation only; do not change the page system." Tokens below already exist in `site/assets/lc.css` unless marked new. Keep `--wrap:1400px`, `--gutter:28px`, body 20/1.4.

**Colour use.** Contrast on white: #0C0805 19.95, #3A3C2D 11.27, #2C4259 10.34, #C65C29 4.23, #B77430 3.78, #B1B0B9 2.15.
- Text: #0C0805, #3A3C2D, #2C4259 at any size.
- #C65C29 and #B77430: text on white only at 24px and up. On #0C0805 both pass at any size (4.72, 5.28).
- #B1B0B9: rules only on white. Never text. Never the only edge of a field.

**Grid (new `.ledger`).** At 1440: 12 columns of 90, gap 24, left edge x=48.
- Wrapper `display:grid; gap:1px; background:#0C0805; border:1px solid #0C0805`. Cells `background:#fff`. Radius 0.
- Inner rows inside a cell: 1px #B1B0B9.
- Cell padding 22 26 (his v1 `.trust li`). Step rows `64px 1fr`, gap 20 (his v1 `.steps li`).
- Label: American Typewriter 13/18, tracked .08em. Active or hover cell inverts to #0C0805 on white text. No shadows anywhere.
- Long text stays within 66 characters a line. An incomplete last row keeps white filler cells, so the grid closes.

**Cards (Servicii).** Three across, each spanning 4 columns, built on `.ledger`.
- Inside: number, title, one body paragraph, arrow. Use `grid-template-rows:subgrid` so titles and bodies align across cards.
- Padding 24 at least, gap 24. Title American Typewriter 28/36. Body Marion 18/26. Number and arrow #C65C29 at 24px, or #3A3C2D if smaller.
- Lead cell option: section heading in a wider first cell, as folk and Slaughter and May do.
- Copy only from the PDF or existing site. Where none exists show [—]. Height follows content, never a fixed tall empty box.
- Black variant for one card at most: #0C0805 fill, white text, #B1B0B9 rules.

**Text boxes (Cum funcționează).** The pre-purge `.gcard` and `.dl-list` shape in white: max 880, 1px border, hairline rows.

**Fields.**
- Label above, always visible, Marion 16/22 #0C0805. Placeholder never replaces a label.
- Input min height 56, padding 14 16, Marion 18, radius 4, white.
- Border 1px #3A3C2D (11.27:1). This replaces the 2px `currentColor` on the public forms only.
- Focus: 2px #C65C29, offset 2 (4.23:1 passes the 3:1 for UI). Current `--bright` is outside the six-colour list, so this needs his call.
- Error: 2px #C65C29 border plus text message in #0C0805. Colour is never the only signal.
- Column gap 22, row gap 18, two-up `1fr 1fr` (his v1 `.form`). One column at 390 and 360. Fewest fields possible. Submit full width, min height 56, #0C0805 fill.

**Artwork.** Files: `img/marble_black_slab.png` 277x432, `img/marble_black_strip.png` 189x683.
- Display at exactly those CSS sizes, never larger. No frame, shadow, opacity, crop or filter. Parent must not clip.
- At 1440: steps ledger in columns 1-6. Slab right edge on the right edge of column 9, top 0. Strip left edge on column 10, top offset 108. Unequal height plus the drop is the asymmetry.
- Keep 36 clear of lava and any rule. Rules stop before the art, never run behind it.
- At 390 and 360: art follows the text, slab left, strip right below it, at native size. Both fit the 304 minimum.

**Open points.**
1. "Full resolution and scale" has a hard limit. Those PNGs are small and render soft on Retina at 1:1. Only a larger source fixes that. His PSD is 1366x768, so check its layers.
2. The order's sentence can read as Servicii or Cum funcționează. HANDOFF item 3 says Cum funcționează. This spec follows HANDOFF.
3. American Typewriter and Marion load from the system, with no `@font-face`. On Windows and Android both fall to generic serif, which changes every measure above. Decide on webfonts and check licences.
4. Three-across assumes the service count from the source text is a multiple of three. If not, filler cells close the row.
