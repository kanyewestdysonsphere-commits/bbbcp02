"""Builds the LegalConsult.md mark family from the LOGO MVP skeleton.
Skeleton (his sketch): tilted L stem, trefoil finial, foot meeting stem in a sharp V,
C wrapping the stem with a peaked (pilos) top, optional ring."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from pen import stroke, blob, circle_pts, lobe, pstroke

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(OUT, exist_ok=True)

# ---- the skeleton, 120 x 120 ------------------------------------------------
STEM_TOP = (43.5, 33)
STEM_BOT = (62.5, 97)
axis = math.degrees(math.atan2(STEM_TOP[1] - STEM_BOT[1], STEM_TOP[0] - STEM_BOT[0]))  # pointing up the stem
TRE = (42.2, 28.6)  # trefoil heart


def key_l(w=6.2, foot_w=5.6, tre=1.0, seed=0):
    d = []
    # stem: pressed hard at the top, released into the V
    d.append(stroke([(42.6, 29.5), (47.8, 47), (54.6, 70), (62.8, 97.6)], w, seed=seed + 1,
                    start=0.7, end=0.62, press=0.07, taper_out=0.12))
    # foot: from the V, up and right, one flick
    d.append(stroke([(61.2, 98.4), (72, 89.6), (83, 80.4), (93.4, 70.8)], foot_w, seed=seed + 2,
                    start=0.8, end=0.3, press=0.08, taper_out=0.35))
    # trefoil: three lobes, a hand's clover
    L = 12.2 * tre
    W = 10.6 * tre
    for k, (da, ll, ww) in enumerate([(0, 1.0, 1.0), (-84, 0.86, 0.92), (86, 0.9, 0.95)]):
        d.append(blob(lobe(TRE[0], TRE[1], axis + da, L * ll, W * ww), seed=seed + 10 + k, wob=0.22))
    return d


def peaked_c(w=4.6, seed=0, brim=True):
    d = []
    # the cap: one pull from the right end up to a sharp peak and down through the stem
    d.append(pstroke([(101.8, 51.8), (78.4, 29.6), (53.8, 49.6)], w * 1.02, seed=seed + 3, start=0.35, end=1.0,
                     press=0.07, taper_in=0.3, taper_out=0.02))
    # the belly: continues from the crossing, around, back into the V
    d.append(stroke([(53.8, 49.6), (49.4, 54), (45.2, 60.4), (42.6, 72),
                     (46.2, 84.4), (54.4, 93.4), (61.6, 97)], w * 1.1, seed=seed + 4,
                    start=0.95, end=0.55, press=0.1, taper_in=0.04, taper_out=0.14))
    if brim:
        # the brim under the cap (the line inside his chevron), lighter hand
        d.append(stroke([(55.4, 50.2), (72, 49.6), (90, 48.6), (99.4, 48.2)], w * 0.5, seed=seed + 5,
                        start=0.5, end=0.2, press=0.12, taper_out=0.5))
    return d


def ring(seed=0, outer=2.5, inner=1.25):
    d = []
    # outer: one loop that overshoots its start, radius creeping (pen, not compass)
    d.append(stroke(circle_pts(60.4, 60.2, 54.2, 53.4, -118, 252, n=60, rot=4, drift=0.012), outer,
                    seed=seed + 7, start=0.12, end=0.12, press=0.3, taper_in=0.1, taper_out=0.12, smooth=4))
    d.append(stroke(circle_pts(59.8, 60.6, 50.2, 50.8, 70, 432, n=60, rot=-3, drift=-0.01), inner,
                    seed=seed + 8, start=0.12, end=0.12, press=0.17, taper_in=0.05, taper_out=0.08, smooth=4))
    return d


def svg(paths, vb="0 0 120 120", fill="currentColor", title="LegalConsult.md", bg=None, extra="", size=None):
    sz = f' width="{size}" height="{size}"' if size else ""
    body = "".join(f'<path d="{p}"/>' for p in paths)
    bgs = bg or ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{sz} role="img" aria-label="{title}">'
            f'<title>{title}</title>{extra}{bgs}<g fill="{fill}">{body}</g></svg>\n')


# ---- cipher: Victorian LC in the same hand ---------------------------------
def spiral(cx, cy, r0, r1, a0, turns, n=30, sx=1.0):
    pts = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(a0 + 360 * turns * t)
        r = r0 + (r1 - r0) * t
        pts.append((cx + r * math.cos(a) * sx, cy + r * math.sin(a)))
    return pts


def cipher(seed=40):
    d = []
    K = 1.16
    S = lambda pts: [(62 + (x - 62) * K, 59 + (y - 62) * K) for x, y in pts]
    # L stem, slightly tilted, heavy
    d.append(stroke(S([(49.8, 29.6), (48.8, 52), (48.3, 74), (49, 93.5)]), 7.0, seed=seed + 1,
                    start=0.6, end=0.7, press=0.06))
    # L top: a curl to the left and a horn to the right
    d.append(stroke(S([(49.6, 29.8)] + spiral(42.2, 31.2, 6.6, 1.6, -25, -0.92, 18)), 3.0, seed=seed + 2,
                    start=1.0, end=0.55, press=0.1, taper_out=0.3))
    d.append(stroke(S([(49.6, 31), (52.6, 27.4), (56, 26.2), (57.8, 27.8)]), 2.6, seed=seed + 3,
                    start=1.0, end=0.35, press=0.06, taper_out=0.45))
    # L foot: out of a curl at the left, a swash under the C, rising right
    d.append(stroke(S(spiral(41.4, 94.2, 1.6, 4.4, 150, 0.85, 16)[::-1] + [(48.6, 94.6), (62, 93.8), (77, 92), (89.6, 86.4)]),
                    3.8, seed=seed + 4, start=0.4, end=0.22, press=0.1, taper_in=0.25, taper_out=0.35))
    # C: a big open bowl through the stem, heavy on the left
    d.append(stroke(S([(84.2, 42.4), (79.6, 37.2), (70.6, 34.6), (58.4, 36.6), (47, 45.6), (41.4, 60.4),
                     (43, 76), (52, 86.6), (65, 90), (77.6, 86.8), (85.6, 80.8)]), 5.0, seed=seed + 5,
                    start=0.32, end=0.32, press=0.16, taper_in=0.14, taper_out=0.16))
    # C terminals: curls ending in a pressed dot
    d.append(stroke(S([(84.2, 42.6)] + spiral(80.8, 47.4, 5.0, 1.4, -60, 0.85, 14)), 2.6, seed=seed + 6,
                    start=0.7, end=0.95, taper_out=0.2, press=0.08))
    d.append(stroke(S([(85.6, 80.6)] + spiral(81.6, 75.2, 5.4, 1.5, 60, -0.85, 14)), 2.6, seed=seed + 7,
                    start=0.7, end=0.95, taper_out=0.2, press=0.08))
    # double oval
    d.append(stroke(circle_pts(60.3, 60, 41.6, 55.4, -100, 268, n=64, rot=1.5, drift=0.01), 2.3,
                    seed=seed + 8, start=0.35, end=0.15, press=0.3, taper_in=0.05, taper_out=0.08, smooth=4))
    d.append(stroke(circle_pts(59.8, 60.2, 38.2, 51.8, 80, 444, n=64, rot=-1.5, drift=-0.008), 1.1,
                    seed=seed + 9, start=0.3, end=0.15, press=0.17, taper_in=0.05, taper_out=0.08, smooth=4))
    return d


MARK = key_l() + peaked_c() + ring()
MARK_NORING = key_l() + peaked_c()

# ---- favicon: no ring, no brim, fat strokes, tight crop ------------------------
def fav_paths():
    """Drawn for 16 px: one pixel = 7.5 units, so strokes ~11, counters >= 12."""
    d = []
    ax = math.degrees(math.atan2(31 - 100, 44 - 61))
    d.append(stroke([(43.6, 30), (51, 62), (60.6, 100.4)], 12.5, seed=61, start=0.85, end=0.8, press=0.05, taper_out=0.1))
    d.append(stroke([(58.6, 101.4), (78, 87), (99, 70)], 11.5, seed=62, start=0.9, end=0.45, press=0.05, taper_out=0.35))
    for k, (da, s) in enumerate([(0, 1.0), (-88, 0.9), (88, 0.9)]):
        d.append(blob(lobe(41.6, 27, ax + da, 20 * s, 18.5 * s), seed=70 + k, wob=0.3))
    # the cap: one pull, right end -> peak -> through the stem, a sharp mitred peak
    d.append(pstroke([(106, 55), (84.2, 31.4), (57.4, 53.2)], 10.6, seed=63, start=0.5, end=1.0, taper_in=0.25, taper_out=0.02))
    d.append(stroke([(57.4, 53.2), (50, 59.6), (39, 70), (34.6, 85), (44, 97.6), (59, 101.8)], 10.5,
                    seed=64, start=1.0, end=0.7, press=0.06, taper_in=0.02, taper_out=0.12))
    return d


if __name__ == "__main__":
    W = lambda n, s: open(os.path.join(OUT, n), "w").write(s)
    W("lc-mark.svg", svg(MARK))
    W("lc-mark-noring.svg", svg(MARK_NORING, vb="30 18 80 88"))
    for name, col in [("orange", "#e8731f"), ("cream", "#efe6da"), ("white", "#fbf7f2"), ("night", "#0c0a08"), ("ink", "#1d150e")]:
        W(f"lc-mark-{name}.svg", svg(MARK, fill=col))
    W("lc-mark-cipher.svg", svg(cipher(), title="LegalConsult.md — cifru LC"))
    # favicon: night tile, orange lines; in dark UI a faint cream rim lifts the tile off the tab bar
    fav = fav_paths()
    style = ('<style>.rim{fill:none;stroke:#efe6da;stroke-opacity:0}'
             '@media (prefers-color-scheme:dark){.rim{stroke-opacity:.18}}</style>')
    tile = ('<rect x="0" y="0" width="120" height="120" rx="24" fill="#0c0a08"/>'
            '<rect class="rim" x="1.5" y="1.5" width="117" height="117" rx="22.5" stroke-width="3"/>')
    # shift skeleton into the tile: skeleton spans ~x30-105, y14-104
    fav_svg = svg(fav, fill="#e8731f", bg=tile, extra=style).replace(
        '<g fill="#e8731f">', '<g fill="#e8731f" transform="translate(60 60) scale(0.96) translate(-66.2 -57)">')
    W("favicon.svg", fav_svg)
    # maskable: same, smaller inside the safe zone (80% circle), full-bleed night
    tile_m = '<rect width="120" height="120" fill="#0c0a08"/>'
    W("maskable.svg", svg(fav, fill="#e8731f", bg=tile_m).replace(
        '<g fill="#e8731f">', '<g fill="#e8731f" transform="translate(60 60) scale(0.66) translate(-66.2 -57)">'))
    # apple/pwa icons: full mark with ring, on night, full-bleed (iOS rounds it)
    W("icon-full.svg", svg(MARK, fill="#e8731f", bg='<rect width="120" height="120" fill="#0c0a08"/>').replace(
        '<g fill="#e8731f">', '<g fill="#e8731f" transform="translate(60 60) scale(0.82) translate(-60 -60)">'))
    print("ok")


# ---- lockups -----------------------------------------------------------------
from letters import word


def g(paths, tf):
    return f'<g transform="{tf}">' + "".join(f'<path d="{p}"/>' for p in paths) + "</g>"


def lockups():
    W = lambda n, s: open(os.path.join(OUT, n), "w").write(s)
    # primary: full mark + word, word cap height ~ 0.36 of the mark
    k = 1.24
    wp, adv = word("LegalConsult.md", 0, 0, w=3.6, scale=1.0)
    vbw = 140 + adv * k + 6
    body = g(MARK, "") + g(wp, f"translate(140 {60 - 26 * k:.2f}) scale({k})")
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vbw:.1f} 120" role="img" aria-label="LegalConsult.md">'
         f'<title>LegalConsult.md</title><g fill="currentColor">{body}</g></svg>\n')
    W("lc-lockup.svg", s)
    for name, col in [("orange", "#e8731f"), ("cream", "#efe6da"), ("ink", "#1d150e"), ("white", "#fbf7f2"), ("night", "#0c0a08")]:
        W(f"lc-lockup-{name}.svg", s.replace('fill="currentColor"', f'fill="{col}"'))
    # header: the 16px-drawn mark (no ring) + a heavier word, for 28-36 px tall
    k2 = 1.62
    wp2, adv2 = word("LegalConsult.md", 0, 0, w=4.4, seed=200, scale=1.0)
    body2 = g(fav_paths(), "translate(-22 -5.5)") + g(wp2, f"translate(100 {54 - 26 * k2:.2f}) scale({k2})")
    vbw2 = 100 + adv2 * k2 + 4
    s2 = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vbw2:.1f} 104" role="img" aria-label="LegalConsult.md">'
          f'<title>LegalConsult.md</title><g fill="currentColor">{body2}</g></svg>\n')
    W("lc-lockup-header.svg", s2)
    for name, col in [("orange", "#e8731f"), ("cream", "#efe6da"), ("ink", "#1d150e")]:
        W(f"lc-lockup-header-{name}.svg", s2.replace('fill="currentColor"', f'fill="{col}"'))
    # small mark for UI (header/rails): the 16px drawing, no tile
    W("lc-mark-small.svg", svg(fav_paths(), vb="22 5.5 89 103"))
    for name, col in [("orange", "#e8731f"), ("cream", "#efe6da"), ("white", "#fbf7f2"), ("night", "#0c0a08")]:
        W(f"lc-mark-small-{name}.svg", svg(fav_paths(), vb="22 5.5 89 103", fill=col))


lockups()
