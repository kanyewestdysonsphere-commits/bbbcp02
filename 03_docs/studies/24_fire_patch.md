# The lamp: patch against site/ (snapshot 2026-11-07 09:27)

Chosen: WebGL shader over the whole lamp, plus one viewport-sized canvas for flood and field.
Apply by copying from `out/`, or by the diffs below. Nothing else in site/ changes.

| File | Action |
|---|---|
| `site/assets/glass.js` | replace with `out/assets/glass.js` (whole file) |
| `site/assets/lc.css` | diff below |
| `site/assets/lc.js` | diff below (one line: blend and opacity removed) |
| `site/index.html` | diff below (cache versions only) |
| `site/img/lamp_hero.webp` | new, 97 KB, still for no WebGL |
| `site/img/lamp_run.webp` | new, 35 KB, still for no WebGL |

New assets: 132 KB. glass.js grows 6 KB. glass.jpg and height.jpg stay in use; glass.webp is no longer loaded by glass.js.

## What changed
- Glass: full 288 pane in the hero, narrows to the 140 gap in the run, to the neck at the flood. Soft edges everywhere. Bricks never stretched. Replaces the `hero` factor that faded the pane out and the ragged flame cut-out.
- Lava: now in the shader, at MVP v1 values: column 18, blobs r 6-15 pulsing x1.35, centres within 7 of the axis, 9-23 s. Goo is a smooth union. Tube on axis 720. The dark tube interior comes from MVP v1.
- Fusion: bricks refract the fire and the lava's light. Fire warms his greys and lights his orange half, never blacks them out.
- Flood: molten at the neck, cooling down into the halftone. Heat rises in vertical bands, no flame shapes.
- Field: low-alpha ember mottling, capped below amber, gone before the footer so white text keeps its contrast.
- Colour ramp: #0C0805 #C65C29 #F15A24 #F7931E, white. #B77430 arrives through his glass.

## Behaviour
- Off screen: each canvas stops by IntersectionObserver; hidden tab stops too. 30 fps cap. Lamp draws only the band on screen.
- SVG lava is paused whenever the shader or the stills are on.
- Reduced motion: one frame, redrawn only on scroll.
- No WebGL or context lost: `.lamp-still` with the two stills; SVG flood and field tile unchanged.

## Measured (Chromium via Playwright)
| Check | Result |
|---|---|
| Draws per second, top of page | lamp 26-29, forge 0 |
| Draws per second, field and footer | lamp 0, forge 25-29 |
| Reduced motion, idle | 0 draws |
| Horizontal overflow at 1440, 390, 360, 1920 | none |
| Console errors, failed requests | none (live, reduced, no WebGL) |

## Trials (shots/cmp_hero.png, shots/cmp_390.png; left to right A, B, C)
- A, WebGL: chosen. Only one where lava and bricks actually fuse. Four rounds (a1, a2, a3, f).
- B, SVG filter: one round. Washes bricks to peach, tartan look, no contact with the lava, full-height filter repaint. Dropped.
- C, layered gradients with a Recraft texture: one round. Heavy dark bands, electric cracks, no link to the liquid. Dropped; texture not shipped.
Recraft: 40 of 1500 units, one text prompt, no files uploaded.

## Not verified
- Real phones and Safari: all shots are desktop Chromium, so GPU cost, battery and sticky canvas under a moving address bar are untested.
- Context-loss path: written, not triggered.
- Motion judged from stills and draw counts, not watched.
- Stills are baked at 1440 proportions; at 390 the hero still runs past the hero into the run, behind the cards.
- Field fire is his call: it changes the orange field he approved. To remove it, delete the `forge()` call in glass.js.

## Diffs
```diff
--- base/assets/lc.css	2026-11-07 09:27:30
+++ work/assets/lc.css	2026-11-07 09:38:18
@@ -49,6 +49,10 @@
 .building{display:block;width:100%;height:100%}
 .over{position:absolute;inset:0;pointer-events:none}
 #glass{position:absolute;z-index:0;pointer-events:none}
+.lamp-still{background:url(../img/lamp_hero.webp) center top/100% auto no-repeat;-webkit-mask-image:linear-gradient(#000 calc(100% - 170px),transparent);mask-image:linear-gradient(#000 calc(100% - 170px),transparent)}
+.lamp-still::before{content:"";position:absolute;left:0;right:0;top:var(--hero);bottom:0;background:url(../img/lamp_run.webp) center top/var(--rw) var(--rh) repeat-y}
+.forge{position:absolute;left:0;right:0;bottom:0;z-index:-1;pointer-events:none}
+.forge canvas{position:sticky;top:0;display:block;width:100%;height:100vh;height:100lvh}
 .over{z-index:1}
 /* one black marble, veins only, under the front page; it ends at the Servicii headline */
 .veins{position:absolute;top:0;left:0;right:0;height:1300px;background:url(../img/veins.webp) center top/max(100%,1000px) auto no-repeat;opacity:.72;mix-blend-mode:multiply;pointer-events:none;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent)}
@@ -240,6 +244,7 @@
   .olive{display:none}
   .hero{min-height:0;display:flex;flex-direction:column}
   .hero-copy{position:relative;left:auto;top:auto;width:auto;max-width:640px;margin:92px var(--gutter) 18px;padding:20px;order:1}
+  .lamp-still{-webkit-mask-image:linear-gradient(transparent,#000 60px,#000 calc(100% - 170px),transparent);mask-image:linear-gradient(transparent,#000 60px,#000 calc(100% - 170px),transparent)}
   .stage{position:relative;inset:auto;order:2;aspect-ratio:940/900;-webkit-mask-image:linear-gradient(transparent,#000 60px);mask-image:linear-gradient(transparent,#000 60px)}
 }
 /* ---------- phone: the lamp stays on the axis; floors sit in front of it ---------- */
--- base/index.html	2026-11-07 09:27:30
+++ work/index.html	2026-11-07 09:36:44
@@ -8,7 +8,7 @@
 <meta name="robots" content="noindex, nofollow">
 <meta name="referrer" content="no-referrer">
 <link rel="icon" href="img/mark/favicon.svg" type="image/svg+xml">
-<link rel="stylesheet" href="assets/lc.css?13">
+<link rel="stylesheet" href="assets/lc.css?14">
 </head>
 <body>
 <a class="skip" href="#agent">Sari la asistent</a>
@@ -165,7 +165,7 @@
 <script src="assets/api-config.js"></script>
 <script src="assets/stairs.js"></script>
 <script src="assets/store.js?2"></script>
-<script src="assets/lc.js?14"></script>
-<script src="assets/glass.js?10"></script>
+<script src="assets/lc.js?15"></script>
+<script src="assets/glass.js?11"></script>
 </body>
 </html>
--- base/assets/lc.js	2026-11-07 09:27:30
+++ work/assets/lc.js	2026-11-07 09:32:16
@@ -5,7 +5,7 @@
   line:'#0C0805',                       /* his ruling 2026-11-06: white ground like his schemas, lines black and gray, no orange */
   grey:'#B1B0B9',
   lineOver:'#0C0805',                   /* black where a line crosses glass or marble */
-  glass:{on:true,blend:'multiply',opacity:.9,x:576,w:288,h:900,stacked:{x:460,w:520,h:900}}   /* his PSD, the lamp's full height. Wider when stacked: bricks stay bricks */
+  glass:{on:true,x:576,w:288,h:900,stacked:{x:460,w:520,h:900}}   /* his PSD, the lamp's full height. Wider when stacked: bricks stay bricks */
 };
 const NS='http://www.w3.org/2000/svg';
 const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e;};
```
