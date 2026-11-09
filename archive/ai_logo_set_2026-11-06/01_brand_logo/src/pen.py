"""Pen engine: centerline -> filled outline with pressure, wobble and tapered ends.
Deterministic (seeded) so the mark is stable between runs."""
import math, random


def catmull(pts, n=14):
    """Catmull-Rom through pts, n samples per segment."""
    if len(pts) < 3:
        (x0, y0), (x1, y1) = pts
        return [(x0 + (x1 - x0) * i / (n * 2), y0 + (y1 - y0) * i / (n * 2)) for i in range(n * 2 + 1)]
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t +
                                    (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
                                    (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    out.append(pts[-1])
    return out


def resample(c, step=1.1):
    out = [c[0]]
    acc = 0
    for a, b in zip(c, c[1:]):
        d = math.dist(a, b)
        if d == 0:
            continue
        acc += d
        if acc >= step:
            out.append(b)
            acc = 0
    if out[-1] != c[-1]:
        out.append(c[-1])
    return out


class Noise:
    """1-D smooth value noise."""
    def __init__(self, seed, knots=6):
        r = random.Random(seed)
        self.v = [r.uniform(-1, 1) for _ in range(knots + 2)]
        self.k = knots

    def __call__(self, t):
        x = t * self.k
        i = int(min(x, self.k - 1e-9))
        f = x - i
        f = f * f * (3 - 2 * f)
        return self.v[i] * (1 - f) + self.v[i + 1] * f


def stroke(pts, w, seed=1, start=0.55, end=0.25, wobble=0.25, press=0.18,
           taper_in=0.12, taper_out=0.22, smooth=14):
    """Return SVG path data for one pen stroke.
    w: nominal width. start/end: width fraction at the two ends.
    wobble: centerline drift (units). press: width variation (fraction)."""
    c = resample(catmull(pts, smooth))
    n = len(c)
    nz_w = Noise(seed * 7 + 1, 3)
    nz_c = Noise(seed * 13 + 5, 2)
    L, R = [], []
    for i, p in enumerate(c):
        t = i / (n - 1)
        a = c[max(i - 1, 0)]
        b = c[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d
        # pressure profile: quick attack, long body, tapered release
        if t < taper_in:
            k = start + (1 - start) * math.sin((t / taper_in) * math.pi / 2)
        elif t > 1 - taper_out:
            u = (t - (1 - taper_out)) / taper_out
            k = 1 - (1 - end) * (u ** 1.6)
        else:
            k = 1
        hw = w / 2 * k * (1 + press * nz_w(t))
        off = wobble * nz_c(t)
        cx, cy = p[0] + nx * off, p[1] + ny * off
        L.append((cx + nx * hw, cy + ny * hw))
        R.append((cx - nx * hw, cy - ny * hw))
    # caps: half-round at both ends
    def cap(p_center, p_from, p_to, steps=5):
        ang0 = math.atan2(p_from[1] - p_center[1], p_from[0] - p_center[0])
        ang1 = math.atan2(p_to[1] - p_center[1], p_to[0] - p_center[0])
        r = math.dist(p_from, p_center)
        da = ang1 - ang0
        while da > 0:
            da -= 2 * math.pi
        # go the "outward" way (clockwise with our orientation)
        return [(p_center[0] + r * math.cos(ang0 + da * s / steps),
                 p_center[1] + r * math.sin(ang0 + da * s / steps)) for s in range(1, steps)]
    ce = ((L[-1][0] + R[-1][0]) / 2, (L[-1][1] + R[-1][1]) / 2)
    cs = ((L[0][0] + R[0][0]) / 2, (L[0][1] + R[0][1]) / 2)
    ring = L + cap(ce, L[-1], R[-1]) + R[::-1] + cap(cs, R[0], L[0])
    return smooth_path(ring)


def blob(pts, seed=1, wob=0.25, smooth=10):
    """Closed filled shape through pts (a lobe, a ball terminal)."""
    r = random.Random(seed)
    pts = [(x + r.uniform(-wob, wob), y + r.uniform(-wob, wob)) for x, y in pts]
    closed = pts + pts[:3]
    c = catmull(closed, smooth)
    # drop the duplicated lead-in / tail so it closes cleanly
    seg = smooth
    c = c[seg:seg * (len(pts) + 1)]
    return smooth_path(c)


def f(v):
    s = f"{v:.1f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


def smooth_path(ring):
    """Quadratic midpoint smoothing of a closed polygon."""
    ring = ring[::2] if len(ring) > 400 else ring
    m = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(ring, ring[1:] + ring[:1])]
    d = [f"M{f(m[-1][0])} {f(m[-1][1])}"]
    for p, q in zip(ring, m):
        d.append(f"Q{f(p[0])} {f(p[1])} {f(q[0])} {f(q[1])}")
    return "".join(d) + "Z"


def circle_pts(cx, cy, rx, ry, a0, a1, n=40, rot=0, drift=0.0):
    """Points along an ellipse arc; drift makes the radius creep (a pen loop that doesn't close true)."""
    out = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(a0 + (a1 - a0) * t)
        k = 1 + drift * t
        x, y = rx * k * math.cos(a), ry * k * math.sin(a)
        cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        out.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
    return out


def lobe(cx, cy, ang, length, width, n=16):
    """Teardrop pointing away from (cx,cy) along ang (deg)."""
    a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a)
    vx, vy = -uy, ux
    pts = []
    for i in range(n):
        t = i / n * 2 * math.pi
        # teardrop: narrow at base (t=pi), round at tip
        s = (1 - math.cos(t)) / 2          # 0 at base, 1 at tip
        x = s * length
        y = math.sin(t) * width / 2 * (0.35 + 0.65 * math.sin(s * math.pi * 0.62 + 0.25))
        pts.append((cx + ux * x + vx * y, cy + uy * x + vy * y))
    return pts


def pstroke(pts, w, seed=1, start=0.5, end=0.3, press=0.06, wobble=0.1, taper_in=0.12, taper_out=0.3, step=1.1):
    """Polyline stroke with mitred (sharp) corners: for the peak of the cap."""
    segs = list(zip(pts, pts[1:]))
    lens = [math.dist(a, b) for a, b in segs]
    tot = sum(lens)
    def nrm(a, b):
        d = math.dist(a, b)
        return (-(b[1] - a[1]) / d, (b[0] - a[0]) / d)
    nz_w = Noise(seed * 7 + 1, 3)
    samples = []  # (point, t, normal, miter_scale)
    acc = 0
    for si, ((a, b), L) in enumerate(zip(segs, lens)):
        n = max(2, int(L / step))
        nv = nrm(a, b)
        for k in range(n):
            u = k / n
            p = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            if k == 0 and si > 0:
                n0 = nrm(*segs[si - 1])
                mx, my = n0[0] + nv[0], n0[1] + nv[1]
                ml = math.hypot(mx, my)
                mx, my = mx / ml, my / ml
                sc = 1 / max(0.25, mx * nv[0] + my * nv[1])
                samples.append((p, (acc + L * u) / tot, (mx, my), sc))
            else:
                samples.append((p, (acc + L * u) / tot, nv, 1))
        acc += L
    samples.append((pts[-1], 1.0, nrm(*segs[-1]), 1))
    Lp, Rp = [], []
    for p, t, (nx, ny), sc in samples:
        if t < taper_in:
            k = start + (1 - start) * math.sin((t / taper_in) * math.pi / 2)
        elif t > 1 - taper_out:
            u = (t - (1 - taper_out)) / taper_out
            k = 1 - (1 - end) * (u ** 1.6)
        else:
            k = 1
        hw = w / 2 * k * (1 + press * nz_w(t)) * sc
        Lp.append((p[0] + nx * hw, p[1] + ny * hw))
        Rp.append((p[0] - nx * hw, p[1] - ny * hw))
    def cap(c, a, b, steps=5):
        a0 = math.atan2(a[1] - c[1], a[0] - c[0]); a1 = math.atan2(b[1] - c[1], b[0] - c[0])
        r = math.dist(a, c); da = a1 - a0
        while da > 0: da -= 2 * math.pi
        return [(c[0] + r * math.cos(a0 + da * s / steps), c[1] + r * math.sin(a0 + da * s / steps)) for s in range(1, steps)]
    ce = ((Lp[-1][0] + Rp[-1][0]) / 2, (Lp[-1][1] + Rp[-1][1]) / 2)
    cs = ((Lp[0][0] + Rp[0][0]) / 2, (Lp[0][1] + Rp[0][1]) / 2)
    return smooth_path(Lp + cap(ce, Lp[-1], Rp[-1]) + Rp[::-1] + cap(cs, Rp[0], Lp[0]))
