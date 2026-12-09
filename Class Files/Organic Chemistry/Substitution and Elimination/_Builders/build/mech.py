"""Mechanism pictures (curved arrows) built from real molecule objects.

Every species drawn here is a skel.Mol with its atoms, bonds and formal charges, so verify_structures.py can convert it to an
RDKit molecule (which refuses impossible valences, for example a carbon with four bonds and a + charge) and check that the atoms
and charges balance across every arrow.  STEPS[name] lists the (reactants, products) of each step, using the same objects
that were drawn.
"""
import os, math
import skel
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch
from skel import Mol, chain, draw_mol, INK, FONT

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "..", "img")
RED = "#d00000"
GRAY = "#555"
TEAL = "#0c8599"
STEPS = {}


def P(name):
    return os.path.join(IMG, name + ".png")


ARROWS = []       # arrows asked for in the picture being drawn; they are placed and drawn when the picture is saved
PROBLEMS = []     # arrows that still run over a bond or a label after placement (should stay empty)


def _bezier(p, q, rad, n=60):
    """Points on the path matplotlib draws for connectionstyle arc3 (a quadratic curve)."""
    cx, cy = (p[0] + q[0]) / 2 + rad * (q[1] - p[1]), (p[1] + q[1]) / 2 - rad * (q[0] - p[0])
    return [((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * cx + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * cy + t * t * q[1])
            for t in (k / n for k in range(n + 1))]


def _dist_seg(pt, a, b):
    vx, vy = b[0] - a[0], b[1] - a[1]
    L = vx * vx + vy * vy or 1e-9
    t = max(0.0, min(1.0, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / L))
    return math.hypot(pt[0] - a[0] - t * vx, pt[1] - a[1] - t * vy)


def _label_r(label):
    return 0.3 if len(label) <= 1 else 0.3 + 0.12 * (len(label) - 1)


def _in_box(pt, x, y, grow=0.02):
    b = skel.BOX.get((round(x, 3), round(y, 3)))
    if b is None:
        return False
    return b[0] - grow < pt[0] < b[1] + grow and b[2] - grow < pt[1] < b[3] + grow


def _tighten(q, p):
    """Move the tip of an arrow that ends on an atom to just outside that atom's label."""
    best = min(skel.ATOMS, key=lambda a: math.hypot(a[0] - q[0], a[1] - q[1]), default=None)
    if best is None or math.hypot(best[0] - q[0], best[1] - q[1]) > 1.0:
        return q
    d = math.hypot(q[0] - best[0], q[1] - best[1]) or 1.0
    r = skel.ray_r(best[0], best[1], (q[0] - best[0]) / d, (q[1] - best[1]) / d, 0.05) if best[2] else 0.2
    return (best[0] + r * (q[0] - best[0]) / d, best[1] + r * (q[1] - best[1]) / d), best


def _own_bond(p):
    """The bond an arrow starts from (the one closest to its tail), if the tail is close to one."""
    best, bd = None, 0.25
    for a, b in skel.SEGS:
        d = _dist_seg(p, a, b)
        if d < bd:
            best, bd = (a, b), d
    return best


def clash(p, q, rad, tgt=None, clear=0.13, own=None):
    """First place a candidate arrow comes within `clear` of a bond or of another atom's label, or None.  The bond it starts from is
    allowed near the tail only; after that the arrow must have left it (so it does not hug or run along its own bond)."""
    pts = _bezier(p, q, rad)
    for k, pt in enumerate(pts):
        if math.hypot(pt[0] - q[0], pt[1] - q[1]) < 0.22:
            continue                       # the tip may touch what it points at
        for a, b in skel.SEGS:
            d = _dist_seg(pt, a, b)
            if own is not None and (a, b) == own:
                if k >= 3 and d < 0.11:
                    return ("hugs its own bond", round(pt[0], 2), round(pt[1], 2))
            elif d < clear:
                return ("bond", round(pt[0], 2), round(pt[1], 2))
        for (x0, x1, y0, y1) in TEXTS:
            if k >= 6 and x0 - 0.05 < pt[0] < x1 + 0.05 and y0 - 0.05 < pt[1] < y1 + 0.05:
                return ("text", round(pt[0], 2), round(pt[1], 2))
        for (x, y, lab) in skel.ATOMS:
            if k >= 6 and lab and _in_box(pt, x, y) and (tgt is None or (x, y) != (tgt[0], tgt[1])):
                return ("label " + lab, round(pt[0], 2), round(pt[1], 2))
    return None


def _off(pt, bond, d):
    """Move a point d further from the bond it sits beside (along the line from the bond to the point)."""
    if bond is None or d == 0:
        return pt
    a, b = bond
    vx, vy = b[0] - a[0], b[1] - a[1]
    L = vx * vx + vy * vy or 1e-9
    t = max(0.0, min(1.0, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / L))
    nx, ny = a[0] + t * vx, a[1] + t * vy
    dd = math.hypot(pt[0] - nx, pt[1] - ny)
    if dd < 1e-6:
        return pt
    return (pt[0] + d * (pt[0] - nx) / dd, pt[1] + d * (pt[1] - ny) / dd)


def _side(pt, bond, toward, d):
    """Put pt at distance d from the bond, on the side of the bond that faces `toward`."""
    a, b = bond
    vx, vy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(vx, vy) or 1e-9
    t = max(0.0, min(1.0, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / (L * L)))
    fx, fy = a[0] + t * vx, a[1] + t * vy
    nx, ny = -vy / L, vx / L
    if nx * (toward[0] - fx) + ny * (toward[1] - fy) < 0:
        nx, ny = -nx, -ny
    return (fx + d * nx, fy + d * ny)


def _aim_error(p, q, rad, tgt):
    """Angle (degrees) between the way the arrowhead points and the direction from the tip to the atom it should hit."""
    cx, cy = (p[0] + q[0]) / 2 + rad * (q[1] - p[1]), (p[1] + q[1]) / 2 - rad * (q[0] - p[0])
    a = math.atan2(q[1] - cy, q[0] - cx)
    b = math.atan2(tgt[1] - q[1], tgt[0] - q[0])
    return abs((math.degrees(a - b) + 180) % 360 - 180)


def _place(rec):
    """Fix the final shape of an arrow.  An arrow that ends on an atom gets its tip just outside the atom's label with the head
    aimed at the atom; every arrow is then checked so that it does not run over a bond or another label."""
    p, q, rad = rec["p"], rec["q"], rec["rad"]
    own = _own_bond(p)
    p0 = _side(p, own, q, 0.13) if own else p            # the tail sits beside its bond, on the side the arrow is heading to
    if own and not rec["atom_end"]:
        tb = _own_bond(q)
        if tb is not None and tb != own:
            q = _side(q, tb, p0, 0.09)                  # and the tip stops just short of the bond it forms, on the side it comes from
    if rec["atom_end"] == "tight" and skel.ATOMS:          # keep the direction, just stop at the edge of the atom's label
        out = _tighten(q, p)
        if isinstance(out[0], tuple):
            qq, tgt = out
            tg = (tgt[0], tgt[1])
            for r in [rad] + [s * k for k in (0.2, 0.3, 0.45, 0.6, 0.8, 1.0, 1.3, 1.7) for s in ((1 if rad > 0 else -1), (-1 if rad > 0 else 1))]:
                if clash(p, qq, r, tg, own=own) is None:
                    return p, qq, r, None
            return p, qq, rad, clash(p, qq, rad, tg, own=own)
    elif rec["atom_end"] and skel.ATOMS:
        ref = rec.get("at") or q                         # the atom the arrow is meant to point at (default: the one nearest its tip)
        best = min(skel.ATOMS, key=lambda a: math.hypot(a[0] - ref[0], a[1] - ref[1]))
        if math.hypot(best[0] - ref[0], best[1] - ref[1]) <= 1.0:
            tgt = (best[0], best[1])
            sgn = 1 if rad > 0 else -1
            for dpv in (0.0, 0.05, 0.1, 0.15):
                pp = _off(p0, own, dpv)
                cands = []
                for th in range(0, 360, 6):
                    cx_, cy_ = math.cos(math.radians(th)), math.sin(math.radians(th))
                    r = skel.ray_r(tgt[0], tgt[1], cx_, cy_, 0.05) if best[2] else 0.2
                    qq = (tgt[0] + r * cx_, tgt[1] + r * cy_)
                    if math.hypot(qq[0] - pp[0], qq[1] - pp[1]) < 0.4:
                        continue                       # too short to read as an arrow
                    for mag in (0.25, 0.35, 0.5, 0.65, 0.8, 1.0, 1.3):
                        for s in (sgn, -sgn):
                            rr = s * mag
                            err = _aim_error(pp, qq, rr, tgt)
                            cost = 1.5 * err + 8 * mag + (0 if s == sgn else 20) + 4 * math.hypot(qq[0] - q[0], qq[1] - q[1])
                            cands.append((cost, qq, rr))
                cands.sort(key=lambda c: c[0])
                for cost, qq, rr in cands:
                    if clash(pp, qq, rr, tgt, own=_own_bond(pp) if own else None) is None:
                        return pp, qq, rr, None
            return p, q, rad, clash(p, q, rad, tgt, own=own)
    # an arrow between two bonds: try moving the tail (and the tip) a little way off their bonds, on the side they already sit
    tipb = _own_bond(q)
    for dp, dq in ((0.0, 0.0), (0.04, 0.0), (0.0, 0.04), (0.04, 0.04), (0.08, 0.04), (0.04, 0.08), (0.08, 0.08), (0.12, 0.06), (0.12, 0.12), (0.16, 0.1), (0.2, 0.1), (0.26, 0.1)):
        pp, qq = _off(p0, own, dp), _off(q, tipb, dq)
        for r in [rad] + [s * m_ for m_ in (0.15, 0.2, 0.3, 0.45, 0.6, 0.8, 1.0, 1.3, 1.7) for s in ((1 if rad > 0 else -1), (-1 if rad > 0 else 1))]:
            if clash(pp, qq, r, own=_own_bond(pp) if own else None) is None:
                return pp, qq, r, None
    return p0, q, rad, clash(p0, q, rad, own=own)


def canvas(w, h, xlim, ylim):
    del skel.SEGS[:]; del skel.ATOMS[:]; del ARROWS[:]
    fig = plt.figure(figsize=(w, h))
    ax = fig.add_axes([0, 0, 1, 1])
    _save = fig.savefig

    def checked(path, *a, **k):
        for rec in ARROWS:
            p, q, rad, bad = _place(rec)
            if bad:
                PROBLEMS.append((os.path.basename(str(path)), bad, rec["p"], rec["q"]))
            ax.add_patch(FancyArrowPatch(p, q, connectionstyle="arc3,rad=%s" % rad, arrowstyle="-|>", mutation_scale=14,
                                         color=RED, lw=rec["lw"], shrinkA=0, shrinkB=0, zorder=6))
        del ARROWS[:]
        return _save(path, *a, **k)
    fig.savefig = checked
    ax.set_xlim(*xlim); ax.set_ylim(*ylim); ax.axis("off"); ax.set_aspect("equal")
    return fig, ax


TEXTS = []        # boxes of the captions, headings and + signs in the picture, so arrows can keep clear of them


def T(ax, x, y, s, size=12, color=INK, ha="center", va="center", **kw):
    try:
        if color != TEAL:                                   # only the step headings matter here
            raise ValueError
        w, h = skel._text_size(ax, s, size)
        x0 = x - w / 2 if ha == "center" else (x if ha == "left" else x - w)
        TEXTS.append((x0, x0 + w, y - h / 2, y + h / 2))
    except Exception:
        pass
    ax.text(x, y, s, ha=ha, va=va, fontsize=size, color=color, family=FONT, **kw)


def curved(ax, p, q, rad=-0.35, lw=1.8, atom_end=False, at=None):
    """Ask for a curved arrow.  atom_end=True means its tip should sit just outside the atom it points to."""
    ARROWS.append(dict(p=p, q=q, rad=rad, lw=lw, atom_end=atom_end, at=at))


def straight(ax, x0, x1, y, label=""):
    ax.annotate("", xy=(x1, y), xytext=(x0, y), arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.5))
    if label:
        T(ax, (x0 + x1) / 2, y + 0.45, label, 11)


class At:
    """A molecule drawn at an offset; .p(i) is the position of atom i, .mid(i, j) the middle of a bond."""

    def __init__(self, ax, mol, ox, oy, size=14):
        self.m, self.ox, self.oy = mol, ox, oy
        draw_mol(ax, mol, ox=ox, oy=oy, size=size)

    def p(self, i, dx=0.0, dy=0.0):
        x, y, _ = self.m.atoms[i]
        return (x + self.ox + dx, y + self.oy + dy)

    def mid(self, i, j, dx=0.0, dy=0.0):
        a, b = self.p(i), self.p(j)
        return ((a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy)


# ------------------------------------------------------------------ the small species
def ion(label, charge):
    m = Mol()
    m.add(0, 0, label, charge)
    return m


def hydroxide():
    return ion("HO", -1)


def bromide():
    return ion("Br", -1)


def water():
    return ion("H₂O", 0)


def methyl_halide(x_label, x_dx):
    """C with three H and a substituent X, X on the side given by x_dx (+1 right, -1 left)."""
    m = Mol()
    c = m.add(0, 0, "C")
    for dx, dy in ((0.0, 0.95), (-0.62 * x_dx, -0.8), (0.62 * x_dx, -0.8)):
        h = m.add(dx, dy, "H")
        m.bond(c, h)
    x = m.add(1.5 * x_dx, 0, x_label)
    m.bond(c, x)
    return m


def ethanol(charge_o=0, o_left=False):
    """CH3-CH2-OH drawn as a zigzag.  O on the right by default, on the left with o_left.
    With charge_o=+1 it is the protonated ethanol, CH3CH2-OH2(+)."""
    end = 0 if o_left else 2
    lab = ("OH₂" if charge_o else "OH") if not o_left else ("H₂O" if False else ("OH₂" if charge_o else "HO"))
    m = chain(3, end_labels={end: lab})
    if charge_o:
        m.charge[end] = charge_o
    return m


def tbu(x_group=None, cation=False, extra=None):
    """tert-butyl skeleton: three CH3 on the central carbon, plus an optional group on the fourth position (X).
    cation=True leaves the fourth position empty and puts a + on the central carbon (three bonds only)."""
    if cation:
        m = chain(3, subs={1: [("", "plain")]})
        m.charge[1] = 1
        return m
    return chain(3, subs={1: [(x_group, "plain"), ("", "plain")]})


def oxonium(h=True):
    """(CH3)3C-O(+)(H)-CH2CH3, or the neutral ether (CH3)3C-O-CH2CH3 when h=False.  Returns (mol, index of O, index of H)."""
    m = Mol()
    c = m.add(0, 0)
    for x, y in ((-0.87, 0.5), (0.87, 0.5), (0.0, 1.0)):
        a = m.add(x, y)
        m.bond(c, a)
    o = m.add(0, -1.0, "O", 1 if h else 0)
    m.bond(c, o)
    hh = None
    if h:
        hh = m.add(0.75, -1.5, "H")
        m.bond(o, hh)
    e1 = m.add(-0.87, -1.5)
    m.bond(o, e1)
    e2 = m.add(-1.73, -1.0)
    m.bond(e1, e2)
    return m, o, hh


# ------------------------------------------------------------------ SN2
def sn2_mechanism(path=None, stage=2):
    fig, ax = canvas(9.9, 2.9, (0, 16.5), (-1.9, 2.0))
    hyd, mebr = hydroxide(), methyl_halide("Br", 1)
    meoh, brm = methyl_halide("HO", -1), bromide()
    a = At(ax, hyd, 1.2, 0.2)
    T(ax, 3.1, 0.2, "+", 17)
    b = At(ax, mebr, 5.2, 0.2)
    T(ax, 1.2, -0.95, "nucleophile", 11, GRAY); T(ax, 6.9, -0.95, "leaving group", 11, GRAY)
    if stage >= 1:
        curved(ax, (1.55, 0.78), (4.82, 0.5), rad=-0.32, atom_end='tight')
        curved(ax, (b.mid(0, 4)[0] + 0.1, b.mid(0, 4)[1] + 0.08), (b.p(4)[0] + 0.05, b.p(4)[1] + 0.5), rad=-0.8, atom_end=True, at=b.p(4))
        T(ax, 5.2, -1.7, "attacks from the back side", 11, GRAY)
    if stage >= 2:
        straight(ax, 8.9, 10.5, 0.2, "SN2")
        At(ax, meoh, 12.9, 0.2)
        T(ax, 14.4, 0.2, "+", 17)
        At(ax, brm, 15.6, 0.2)
    fig.savefig(path or P("sn2_mech"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["sn2"] = [([hyd, mebr], [meoh, brm])]


# ------------------------------------------------------------------ E2
def e2_mechanism(path=None, stage=2):
    fig, ax = canvas(9.4, 3.3, (-4.2, 11.6), (-2.3, 2.7))
    sub = chain(3, subs={1: [("Br", "plain")]})
    h = sub.add(sub.atoms[0][0] - 0.5, sub.atoms[0][1] + 0.87, "H")
    sub.bond(0, h)
    hyd, prop, wat, brm = hydroxide(), chain(3, double=[(0, 1)]), water(), bromide()
    A = At(ax, sub, 0.0, 0.0)
    brx = [i for i, a in enumerate(sub.atoms) if a[2] == "Br"][0]
    H = At(ax, hyd, -3.2, 1.9)
    T(ax, -2.3, 0.6, "strong base", 11, GRAY)
    if stage >= 1:
        curved(ax, (-2.75, 2.35), (A.p(h)[0] - 0.12, A.p(h)[1] + 0.12), rad=-0.3, atom_end=True, at=A.p(h))
        curved(ax, A.mid(0, h, 0.08, -0.08), A.mid(0, 1, -0.05, 0.12), rad=-0.55)
        curved(ax, (A.p(1)[0] + 0.12, (A.p(1)[1] + A.p(brx)[1]) / 2 + 0.05), (A.p(brx)[0] + 0.42, A.p(brx)[1] + 0.15), rad=0.55, atom_end=True, at=A.p(brx))
        T(ax, 0.9, -1.85, "H and Br must be anti-periplanar", 11, GRAY)
    if stage >= 2:
        straight(ax, 3.7, 5.5, 0.4, "E2")
        At(ax, prop, 6.2, 0.0)
        T(ax, 8.6, 0.4, "+", 15)
        At(ax, wat, 9.4, 0.4)
        T(ax, 10.4, 0.4, "+", 15)
        At(ax, brm, 11.2, 0.4)
    fig.savefig(path or P("e2_mech"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["e2"] = [([sub, hyd], [prop, wat, brm])]


# ------------------------------------------------------------------ SN1
def sn1_mechanism(path=None):
    fig, ax = canvas(9.5, 8.0, (0, 19), (-16.2, 0.4))
    # step 1
    T(ax, 0.2, -0.3, "Step 1  (slow): the leaving group leaves", 11, TEAL, ha="left", fontweight="bold")
    rbr, cat, brm = tbu("Br"), tbu(cation=True), bromide()
    a = At(ax, rbr, 1.2, -2.6)
    br_i = [i for i, x in enumerate(rbr.atoms) if x[2] == "Br"][0]
    curved(ax, (a.mid(1, br_i)[0] + 0.12, a.mid(1, br_i)[1] + 0.05), (a.p(br_i)[0] + 0.6, a.p(br_i)[1] + 0.3), rad=-0.7, atom_end=True, at=a.p(br_i))
    straight(ax, 5.6, 8.2, -2.4)
    At(ax, cat, 9.6, -2.6)
    T(ax, 12.6, -2.4, "+", 16)
    At(ax, brm, 14.0, -2.4)
    T(ax, 10.8, -4.3, "carbocation intermediate", 10.5, GRAY)
    # step 2
    T(ax, 0.2, -5.3, "Step 2: the solvent (a weak nucleophile) attacks the carbocation", 11, TEAL, ha="left", fontweight="bold")
    cat2, eth = tbu(cation=True), ethanol(o_left=True)
    ox, o, hh = oxonium(True)
    c2 = At(ax, cat2, 1.2, -8.0)
    T(ax, 4.6, -7.8, "+", 16)
    e = At(ax, eth, 6.4, -8.2)
    curved(ax, (e.p(0)[0] - 0.3, e.p(0)[1] + 0.15), (c2.p(1)[0] + 0.5, c2.p(1)[1] + 0.2), rad=0.45, atom_end=True, at=c2.p(1))
    T(ax, 7.2, -9.3, "ethanol (the solvent)", 10.5, GRAY)
    straight(ax, 9.9, 12.2, -7.8)
    At(ax, ox, 14.6, -7.5)
    T(ax, 15.8, -9.5, "oxonium ion", 10.5, GRAY)
    # step 3
    T(ax, 0.2, -10.7, "Step 3: a second solvent molecule removes the proton from oxygen", 11, TEAL, ha="left", fontweight="bold")
    ox2, o2, h2 = oxonium(True)
    eth2 = ethanol(o_left=True)
    ether, _, _ = oxonium(False)
    peth = ethanol(+1)
    p1 = At(ax, ox2, 3.0, -12.4)
    T(ax, 5.6, -13.0, "+", 16)
    b = At(ax, eth2, 6.6, -13.2)
    curved(ax, (b.p(0)[0] - 0.28, b.p(0)[1] + 0.1), (p1.p(h2)[0] + 0.1, p1.p(h2)[1] + 0.12), rad=-0.5, atom_end=True, at=p1.p(h2))
    straight(ax, 9.6, 11.2, -12.9)
    At(ax, ether, 13.4, -12.4)
    T(ax, 15.4, -12.9, "+", 16)
    At(ax, peth, 16.2, -13.2)
    T(ax, 3.3, -15.2, "(a base removes a β proton instead: E1, next section)", 10.5, GRAY, ha="left")
    fig.savefig(path or P("sn1_mech"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["sn1"] = [([rbr], [cat, brm]), ([cat2, eth], [ox]), ([ox2, eth2], [ether, peth])]


# ------------------------------------------------------------------ E1
def e1_mechanism(path=None):
    fig, ax = canvas(9.5, 5.6, (0, 19), (-10.4, 0.6))
    T(ax, 0.2, -0.2, "Step 1  (slow): same as SN1, the leaving group leaves", 11, TEAL, ha="left", fontweight="bold")
    sub = chain(4, subs={1: [("Br", "plain"), ("", "plain")]})
    cat = chain(4, subs={1: [("", "plain")]})
    cat.charge[1] = 1
    brm = bromide()
    a = At(ax, sub, 1.2, -2.7)
    br_i = [i for i, x in enumerate(sub.atoms) if x[2] == "Br"][0]
    curved(ax, (a.mid(1, br_i)[0] + 0.12, a.mid(1, br_i)[1] + 0.05), (a.p(br_i)[0] + 0.6, a.p(br_i)[1] + 0.3), rad=-0.7, atom_end=True, at=a.p(br_i))
    straight(ax, 6.2, 8.6, -2.5)
    At(ax, cat, 10.0, -2.7)
    T(ax, 13.7, -2.5, "+", 16)
    At(ax, brm, 15.0, -2.5)
    T(ax, 10.9, -4.3, "carbocation", 10.5, GRAY)
    T(ax, 0.2, -5.4, "Step 2: a weak base (the solvent) removes a β proton; the C–H electrons become the π bond", 11, TEAL, ha="left", fontweight="bold")
    cat2 = chain(4, subs={1: [("", "plain")]})
    cat2.charge[1] = 1
    h = cat2.add(cat2.atoms[2][0], cat2.atoms[2][1] + 1.0, "H")
    cat2.bond(2, h)
    eth = ethanol(o_left=True)
    alk = chain(4, double=[(1, 2)], subs={1: [("", "plain")]})
    peth = ethanol(+1)
    c = At(ax, cat2, 1.2, -8.6)
    T(ax, 6.2, -8.3, "+", 16)
    e = At(ax, eth, 4.4, -7.0)
    curved(ax, (e.p(0)[0] - 0.3, e.p(0)[1] + 0.1), (c.p(h)[0] + 0.12, c.p(h)[1] + 0.12), rad=0.5, atom_end=True, at=c.p(h))
    curved(ax, c.mid(2, h, 0.08, -0.05), c.mid(1, 2, 0.0, 0.18), rad=-0.8)
    straight(ax, 8.9, 10.6, -8.2)
    At(ax, alk, 12.0, -8.6)
    T(ax, 15.4, -8.2, "+", 16)
    At(ax, peth, 16.1, -8.6)
    T(ax, 13.2, -10.0, "2-methyl-2-butene (Zaitsev, major)", 10.5, GRAY)
    fig.savefig(path or P("e1_mech"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["e1"] = [([sub], [cat, brm]), ([cat2, eth], [alk, peth])]


# ------------------------------------------------------------------ hydride shift
def hydride_shift(path=None):
    fig, ax = canvas(9.0, 2.9, (0, 15), (-2.3, 1.9))
    sec = chain(4, subs={2: [("", "plain"), ("H", "plain")]})
    sec.charge[1] = 1
    ter = chain(4, subs={2: [("", "plain")]})
    ter.charge[2] = 1
    h2 = ter.add(ter.atoms[1][0], ter.atoms[1][1] - 1.0, "H")
    ter.bond(1, h2)
    a = At(ax, sec, 1.5, -0.2)
    hi = [i for i, x in enumerate(sec.atoms) if x[2] == "H"][0]
    curved(ax, a.mid(2, hi, 0.0, 0.05), (a.p(1)[0] + 0.12, a.p(1)[1] + 0.35), rad=0.75, atom_end=True, at=a.p(1))
    T(ax, 2.5, -1.6, "secondary carbocation", 10.5, GRAY)
    T(ax, 4.0, 1.5, "", 10)
    straight(ax, 6.2, 8.4, -0.1, "1,2-hydride shift")
    At(ax, ter, 10.0, -0.2)
    T(ax, 11.0, -1.6, "tertiary carbocation (more stable)", 10.5, GRAY)
    fig.savefig(path or P("hydride_shift"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["hydride_shift"] = [([sec], [ter])]


def methyl_shift(path=None):
    fig, ax = canvas(9.0, 2.9, (0, 15), (-2.3, 1.9))
    sec = chain(4, subs={2: [("", "plain"), ("", "plain")]})
    sec.charge[1] = 1
    ter = chain(4, subs={1: [("", "plain")], 2: [("", "plain")]})
    ter.charge[2] = 1
    a = At(ax, sec, 1.5, -0.2)
    me = [i for i, x in enumerate(sec.atoms) if i > 3][-1]          # the methyl at 120 degrees (toward the cation)
    # choose the methyl closer to atom 1 (the cation carbon)
    cands = [i for i, x in enumerate(sec.atoms) if i > 3]
    me = min(cands, key=lambda i: abs(sec.atoms[i][0] - sec.atoms[1][0]))
    curved(ax, a.mid(2, me, 0.0, 0.05), (a.p(1)[0] + 0.1, a.p(1)[1] + 0.35), rad=0.75, atom_end=True, at=a.p(1))
    T(ax, 2.5, -1.6, "secondary carbocation", 10.5, GRAY)
    straight(ax, 6.2, 8.4, -0.1, "1,2-methyl shift")
    At(ax, ter, 10.0, -0.2)
    T(ax, 11.0, -1.6, "tertiary carbocation (more stable)", 10.5, GRAY)
    fig.savefig(path or P("methyl_shift"), dpi=200, facecolor="white"); plt.close(fig)
    STEPS["methyl_shift"] = [([sec], [ter])]


def build_all():
    for st in (0, 1, 2):
        sn2_mechanism(P("sn2_mech_s%d" % st) if st < 2 else P("sn2_mech"), st)
        e2_mechanism(P("e2_mech_s%d" % st) if st < 2 else P("e2_mech"), st)
    sn1_mechanism()
    e1_mechanism()
    hydride_shift()
    methyl_shift()


if __name__ == "__main__":
    build_all()
    print("mechanism figures written")
