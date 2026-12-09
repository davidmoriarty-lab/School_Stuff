"""Data and figures for the Unit 6 (Stoichiometry) multiple-choice tests and free-response tests, versions A-D.

Every version has the same blueprint so the difficulty matches:
  MC  1 mole to mole (1 step)            6 grams to liters (3 steps)
      2 moles to grams (2 steps)          7 particle diagram, limiting reactant
      3 grams to moles (2 steps)          8 electron configuration of an ion
      4 liters (STP) to grams (3 steps)   9 limiting reactant from two masses
      5 grams to grams (3 steps)         10 percent yield (3-step theoretical yield, then the ratio)
  FR  1 lab on a carbonate/bicarbonate tablet (CO2 lost, moles, mass, percent by mass, gas volume, a sources-of-error question)
      2 BCA table with mol rxn, limiting reactant, theoretical yield, percent yield, excess left over (no percent error)
All answers are computed here (atomic masses to 0.01 g/mol, 22.4 L/mol at STP) and every wrong choice is a specific, named mistake.
"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle
from make_stoich import Rxn, mm_exact, sf, VM          # make_stoich adds Zn to the shared mass table
import build_moles as B
MASS = B.MASS
pretty = B.pretty

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "img")
os.makedirs(IMG, exist_ok=True)
VERSIONS = "ABCD"


def mm(f):
    return mm_exact(f)


def check_balanced(coefs):
    """coefs: {formula: signed coefficient (negative = reactant)}; mass must be conserved."""
    assert abs(sum(c * mm(f) for f, c in coefs.items())) < 1e-6, coefs


def eq_text(left, right):
    """left/right: [(coefficient, formula)] -> 'N₂ + 3H₂ → 2NH₃'."""
    def side(s):
        return " + ".join(("" if c == 1 else str(c)) + pretty(f) for c, f in s)
    return side(left) + " → " + side(right)


class R:
    """A balanced reaction used by the one-step to three-step items."""

    def __init__(self, left, right):
        self.left, self.right = left, right
        self.c = {f: c for c, f in left + right}
        check_balanced({**{f: -c for c, f in left}, **{f: c for c, f in right}})
        self.text = eq_text(left, right)

    def ratio(self, a, b):                       # mol b per mol a
        return self.c[b] / self.c[a]


def fmt_unique(right, cands, unit, nsf, pct=False):
    """Format the right answer and three distinct wrong ones (all different after rounding)."""
    f = lambda v: sf(v, nsf) + (" %" if False else "") + ("%" if pct else (" " + unit if unit else ""))
    rs = f(right)
    out = []
    for c in cands:
        s = f(c)
        if s != rs and s not in out:
            out.append(s)
    assert len(out) >= 3, (rs, out)
    return rs, out[:3]


# ---------------------------------------------------------------- the ten items, one function each
def item_mol_mol(rx, a, b, n, nsf=2):
    ca, cb = rx.c[a], rx.c[b]
    right = n * cb / ca
    rs, wr = fmt_unique(right, [n * ca / cb, n, n * cb, n * ca, n - right, n + right], "mol", nsf)
    q = "For %s, how many moles of %s form when %s mol of %s react completely (with plenty of the other reactant)?" % (
        rx.text, pretty(b), sf(n, nsf), pretty(a))
    why = "%s mol %s × (%d mol %s / %d mol %s) = %s mol." % (sf(n, nsf), pretty(a), cb, pretty(b), ca, pretty(a), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_mol_g(rx, a, b, n, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    right = n * cb / ca * mm(b)
    rs, wr = fmt_unique(right, [n * mm(b), n * ca / cb * mm(b), n * cb / ca, n * cb / ca * mm(a)], "g", nsf)
    q = "For %s, what mass of %s forms from %s mol of %s?" % (rx.text, pretty(b), sf(n, nsf), pretty(a))
    why = "%s mol %s × (%d mol %s / %d mol %s) = %s mol %s × %s g/mol = %s g." % (
        sf(n, nsf), pretty(a), cb, pretty(b), ca, pretty(a), sf(n * cb / ca, nsf), pretty(b), sf(mm(b), 4), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_g_mol(rx, a, b, g, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    right = g / mm(a) * cb / ca
    rs, wr = fmt_unique(right, [g / mm(a), g / mm(a) * ca / cb, g / mm(b) * cb / ca, g * cb / ca], "mol", nsf)
    q = "For %s, how many moles of %s form from %s g of %s (with plenty of the other reactant)?" % (rx.text, pretty(b), sf(g, nsf), pretty(a))
    why = "%s g ÷ %s g/mol = %s mol %s × (%d mol %s / %d mol %s) = %s mol." % (
        sf(g, nsf), sf(mm(a), 4), sf(g / mm(a), nsf), pretty(a), cb, pretty(b), ca, pretty(a), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_L_g(rx, a, b, L, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    right = L / VM * cb / ca * mm(b)
    rs, wr = fmt_unique(right, [L / VM * mm(b), L / VM * ca / cb * mm(b), L / VM * cb / ca * mm(a), L * cb / ca * mm(b)], "g", nsf)
    q = "For %s, what mass of %s forms from %s L of %s gas at STP (with plenty of the other reactant)?" % (rx.text, pretty(b), sf(L, nsf), pretty(a))
    why = "%s L ÷ 22.4 L/mol = %s mol %s × (%d/%d) = %s mol %s × %s g/mol = %s g." % (
        sf(L, nsf), sf(L / VM, nsf), pretty(a), cb, ca, sf(L / VM * cb / ca, nsf), pretty(b), sf(mm(b), 4), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_g_g(rx, a, b, g, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    right = g / mm(a) * cb / ca * mm(b)
    rs, wr = fmt_unique(right, [g / mm(a) * mm(b), g / mm(a) * ca / cb * mm(b), g * cb / ca, g / mm(a) * cb / ca * mm(a)], "g", nsf)
    q = "For %s, what mass of %s forms from %s g of %s (with plenty of the other reactant)?" % (rx.text, pretty(b), sf(g, nsf), pretty(a))
    why = "%s g ÷ %s g/mol = %s mol %s × (%d/%d) = %s mol %s × %s g/mol = %s g." % (
        sf(g, nsf), sf(mm(a), 4), sf(g / mm(a), nsf), pretty(a), cb, ca, sf(g / mm(a) * cb / ca, nsf), pretty(b), sf(mm(b), 4), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_g_L(rx, a, b, g, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    right = g / mm(a) * cb / ca * VM
    rs, wr = fmt_unique(right, [g / mm(a) * VM, g / mm(a) * ca / cb * VM, g / mm(a) * cb / ca, g / mm(a) * cb / ca * mm(b)], "L", nsf)
    q = "For %s, what volume of %s gas at STP forms from %s g of %s (with plenty of the other reactant)?" % (rx.text, pretty(b), sf(g, nsf), pretty(a))
    why = "%s g ÷ %s g/mol = %s mol %s × (%d/%d) = %s mol %s × 22.4 L/mol = %s L." % (
        sf(g, nsf), sf(mm(a), 4), sf(g / mm(a), nsf), pretty(a), cb, ca, sf(g / mm(a) * cb / ca, nsf), pretty(b), sf(right, nsf))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right)


def item_limiting(rx, a, ga, b, gb, nsf=3):
    ra, rb = ga / mm(a) / rx.c[a], gb / mm(b) / rx.c[b]
    assert abs(ra - rb) / min(ra, rb) > 0.08
    lim = a if ra < rb else b
    other = b if lim == a else a
    q = "For %s, a student mixes %s g of %s with %s g of %s. Which reactant is limiting?" % (rx.text, sf(ga, nsf), pretty(a), sf(gb, nsf), pretty(b))
    wrong = [pretty(other), "Neither; they are used up at the same time", "It cannot be determined from the masses alone"]
    why = "mol rxn: %s = %s g ÷ %s g/mol ÷ %d = %s;  %s = %s g ÷ %s g/mol ÷ %d = %s. %s has the smaller mol rxn." % (
        pretty(a), sf(ga, nsf), sf(mm(a), 4), rx.c[a], sf(ra, 3), pretty(b), sf(gb, nsf), sf(mm(b), 4), rx.c[b], sf(rb, 3), pretty(lim))
    return dict(q=q, right=pretty(lim), wrong=wrong, why=why, fig=None, lim=lim)


def item_pct(rx, a, b, g, actual, nsf=3):
    ca, cb = rx.c[a], rx.c[b]
    theo = g / mm(a) * cb / ca * mm(b)
    right = 100 * actual / theo
    assert 70 < right < 95
    rs, wr = fmt_unique(right, [100 * theo / actual, 100 * actual / g, 100 - right, 100 * actual / (theo * 1.0) * 2], "", nsf, pct=True)
    q = ("For %s, %s g of %s react with an excess of the other reactant and %s g of %s are collected. What is the percent yield of %s? "
         "(Hint: start from the mass of %s to find the theoretical yield of %s, then compare it with the actual yield.)") % (
        rx.text, sf(g, nsf), pretty(a), sf(actual, 3), pretty(b), pretty(b), pretty(a), pretty(b))
    why = "Theoretical: %s g ÷ %s × (%d/%d) × %s = %s g %s. Percent yield = %s ÷ %s × 100 = %s%%." % (
        sf(g, nsf), sf(mm(a), 4), cb, ca, sf(mm(b), 4), sf(theo, 3), pretty(b), sf(actual, 3), sf(theo, 3), sf(right, 3))
    return dict(q=q, right=rs, wrong=wr, why=why, fig=None, val=right, theo=theo)


# ---------------------------------------------------------------- electron configurations
SUB = str.maketrans("0123456789+-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻")
ORDER = [("1s", 2), ("2s", 2), ("2p", 6), ("3s", 2), ("3p", 6), ("4s", 2), ("3d", 10)]


def config(z):
    """Ground-state configuration (written in n order) for Z <= 20."""
    left, parts = z, {}
    for name, cap in ORDER:
        k = min(cap, left)
        if k:
            parts[name] = k
        left -= k
        if left == 0:
            break
    return parts


def config_text(parts):
    keys = sorted(parts, key=lambda s: (int(s[0]), "spdf".index(s[1])))
    return "".join("%s%s" % (k, str(parts[k]).translate(SUB)) for k in keys)


def ion_config(z, charge):
    """Remove (charge > 0) or add (charge < 0) electrons, taking them from the outermost shell first."""
    parts = config(z)
    n = abs(charge)
    if charge > 0:
        for _ in range(n):
            top = max(parts, key=lambda s: (int(s[0]), "spdf".index(s[1])))
            parts[top] -= 1
            if parts[top] == 0:
                del parts[top]
    else:
        raise NotImplementedError
    return parts


def item_ion(symbol, z, charge, metal_name, partner_text, product):
    ion = config_text(ion_config(z, charge))
    atom = config_text(config(z))
    partial = config_text(ion_config(z, charge - 1)) if charge > 1 else config_text(config(z + 1))   # one electron too few removed / one gained
    over = config_text(config(z - 2 * charge))                       # twice as many electrons removed as the charge needs
    cands = [atom, partial, over]
    assert len({ion, *cands}) == 4, (symbol, ion, cands)
    q = "%s reacts with %s to form %s. Which electron configuration represents the %s ion in the product?" % (
        metal_name, partner_text, product, metal_name.lower())
    why = "%s loses its outer electrons to form %s%s, which has %d electrons: %s." % (
        symbol, symbol, ("%d+" % charge if charge > 1 else "+").translate(SUB), z - charge, ion)
    return dict(q=q, right=ion, wrong=cands, why=why, fig=None)


# ---------------------------------------------------------------- particle diagram
ATOMS = {"H": ("#FFFFFF", 0.26), "N": ("#4263EB", 0.38), "O": ("#E03131", 0.36), "C": ("#868E96", 0.38)}
SHAPES = {   # name -> [(atom, dx, dy)] with the molecule's centre at 0,0
    "H2": [("H", -0.25, 0), ("H", 0.25, 0)],
    "N2": [("N", -0.34, 0), ("N", 0.34, 0)],
    "O2": [("O", -0.34, 0), ("O", 0.34, 0)],
    "CO": [("C", -0.36, 0), ("O", 0.36, 0)],
    "CH4": [("C", 0, 0), ("H", -0.5, 0.2), ("H", 0.5, 0.2), ("H", -0.3, -0.5), ("H", 0.3, -0.5)],
}


def draw_mol(ax, name, x, y, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    for atom, dx, dy in SHAPES[name]:
        col, r = ATOMS[atom]
        ax.add_patch(Circle((x + dx * ca - dy * sa, y + dx * sa + dy * ca), r, fc=col, ec="black", lw=0.8))


def particle_figure(path, species, seed):
    """species: [(name, count)].  Molecules are placed at random without overlapping."""
    rnd = random.Random(seed)
    W, H = 10.0, 6.4
    fig, ax = plt.subplots(figsize=(3.3, 2.2))
    ax.set_xlim(0, W); ax.set_ylim(-1.6, H + 0.2); ax.set_aspect("equal"); ax.axis("off")
    ax.add_patch(Rectangle((0.1, 0.1), W - 0.2, H - 0.2, fill=False, ec="black", lw=1.6))
    placed = []
    for name, n in species:
        rad = {"CH4": 0.82, "H2": 0.5}.get(name, 0.72)
        for _ in range(n):
            for _try in range(30000):
                x, y = rnd.uniform(0.85, W - 0.85), rnd.uniform(0.85, H - 0.85)
                if all(math.hypot(x - px, y - py) > rad + pr + 0.08 for px, py, pr in placed):
                    placed.append((x, y, rad))
                    draw_mol(ax, name, x, y, rnd.uniform(0, math.pi))
                    break
            else:
                raise RuntimeError("could not place molecules")
    xs = [0.5, 5.2]
    for (name, n), x0 in zip(species, xs):
        draw_mol(ax, name, x0 + 0.6, -0.8, 0)
        ax.text(x0 + 1.6, -0.8, "= " + pretty(name), va="center", fontsize=9)
    fig.savefig(path, dpi=250, bbox_inches="tight", facecolor="white"); plt.close(fig)


def item_particles(rx, a, na, b, nb, path, seed):
    ra, rb = na / rx.c[a], nb / rx.c[b]
    assert ra != rb
    lim = a if ra < rb else b
    other = b if lim == a else a
    more = a if na > nb else b
    assert lim == more, "the limiting reactant must be the one with MORE particles (the trap)"
    particle_figure(path, [(a, na), (b, nb)], seed)
    q = "The box shows a mixture of %s and %s. The reaction is %s. Which reactant is limiting?" % (pretty(a), pretty(b), rx.text)
    wrong = [pretty(other), "Neither; the box is balanced", "It cannot be determined without masses"]
    need = nb / rx.c[b] * rx.c[a] if lim == a else na / rx.c[a] * rx.c[b]
    why = "mol rxn (particles ÷ coefficient): %s = %d ÷ %d = %s; %s = %d ÷ %d = %s. %s is smaller, so %s limits, even though there are more %s particles." % (
        pretty(a), na, rx.c[a], sf(ra, 3), pretty(b), nb, rx.c[b], sf(rb, 3), pretty(lim), pretty(lim), pretty(lim))
    return dict(q=q, right=pretty(lim), wrong=wrong, why=why, fig=path, lim=lim)


# ---------------------------------------------------------------- the four MC versions
def mc_version(v):
    i = VERSIONS.index(v)
    figpath = os.path.join(IMG, "u6mc_particles_%s.png" % v)
    if v == "A":
        items = [
            item_mol_mol(R([(4, "Al"), (3, "O2")], [(2, "Al2O3")]), "Al", "Al2O3", 6.0),
            item_mol_g(R([(2, "KClO3")], [(2, "KCl"), (3, "O2")]), "KClO3", "O2", 0.400),
            item_g_mol(R([(1, "C3H8"), (5, "O2")], [(3, "CO2"), (4, "H2O")]), "C3H8", "CO2", 22.0),
            item_L_g(R([(1, "N2"), (3, "H2")], [(2, "NH3")]), "H2", "NH3", 33.6),
            item_g_g(R([(2, "C2H6"), (7, "O2")], [(4, "CO2"), (6, "H2O")]), "C2H6", "CO2", 15.0),
            item_g_L(R([(2, "H2O2")], [(2, "H2O"), (1, "O2")]), "H2O2", "O2", 17.0),
            item_particles(R([(1, "N2"), (3, "H2")], [(2, "NH3")]), "N2", 3, "H2", 7, figpath, 11),
            item_ion("Mg", 12, 2, "Magnesium", "oxygen", "magnesium oxide, MgO"),
            item_limiting(R([(4, "Al"), (3, "O2")], [(2, "Al2O3")]), "Al", 5.00, "O2", 5.00),
            item_pct(R([(2, "Mg"), (1, "O2")], [(2, "MgO")]), "Mg", "MgO", 6.00, 8.50),
        ]
    elif v == "B":
        items = [
            item_mol_mol(R([(2, "H2S"), (3, "O2")], [(2, "SO2"), (2, "H2O")]), "O2", "SO2", 4.5),
            item_mol_g(R([(2, "NaHCO3")], [(1, "Na2CO3"), (1, "H2O"), (1, "CO2")]), "NaHCO3", "CO2", 0.600),
            item_g_mol(R([(2, "C2H2"), (5, "O2")], [(4, "CO2"), (2, "H2O")]), "C2H2", "CO2", 26.0),
            item_L_g(R([(2, "Na"), (1, "Cl2")], [(2, "NaCl")]), "Cl2", "NaCl", 11.2),
            item_g_g(R([(1, "CH4"), (2, "O2")], [(1, "CO2"), (2, "H2O")]), "CH4", "H2O", 24.0),
            item_g_L(R([(2, "KClO3")], [(2, "KCl"), (3, "O2")]), "KClO3", "O2", 24.5),
            item_particles(R([(2, "H2"), (1, "O2")], [(2, "H2O")]), "H2", 5, "O2", 3, figpath, 7),
            item_ion("Ca", 20, 2, "Calcium", "chlorine", "calcium chloride, CaCl₂"),
            item_limiting(R([(1, "N2"), (3, "H2")], [(2, "NH3")]), "N2", 14.0, "H2", 2.00),
            item_pct(R([(4, "Al"), (3, "O2")], [(2, "Al2O3")]), "Al", "Al2O3", 5.40, 9.00),
        ]
    elif v == "C":
        items = [
            item_mol_mol(R([(2, "Al"), (3, "S")], [(1, "Al2S3")]), "S", "Al2S3", 4.5),
            item_mol_g(R([(2, "H2O2")], [(2, "H2O"), (1, "O2")]), "H2O2", "O2", 0.800),
            item_g_mol(R([(2, "C4H10"), (13, "O2")], [(8, "CO2"), (10, "H2O")]), "C4H10", "CO2", 29.0),
            item_L_g(R([(1, "C3H8"), (5, "O2")], [(3, "CO2"), (4, "H2O")]), "O2", "CO2", 56.0),
            item_g_g(R([(4, "Al"), (3, "O2")], [(2, "Al2O3")]), "Al", "Al2O3", 13.5),
            item_g_L(R([(1, "Zn"), (2, "HCl")], [(1, "ZnCl2"), (1, "H2")]), "HCl", "H2", 14.6),
            item_particles(R([(1, "CH4"), (2, "O2")], [(1, "CO2"), (2, "H2O")]), "CH4", 3, "O2", 5, figpath, 3),
            item_ion("Al", 13, 3, "Aluminum", "oxygen", "aluminum oxide, Al₂O₃"),
            item_limiting(R([(3, "Mg"), (1, "N2")], [(1, "Mg3N2")]), "Mg", 6.00, "N2", 3.00),
            item_pct(R([(2, "Al"), (1, "Fe2O3")], [(1, "Al2O3"), (2, "Fe")]), "Al", "Fe", 5.40, 9.50),
        ]
    else:
        items = [
            item_mol_mol(R([(4, "NH3"), (5, "O2")], [(4, "NO"), (6, "H2O")]), "O2", "H2O", 7.5),
            item_mol_g(R([(2, "H2O")], [(2, "H2"), (1, "O2")]), "H2O", "O2", 1.50),
            item_g_mol(R([(2, "C6H6"), (15, "O2")], [(12, "CO2"), (6, "H2O")]), "C6H6", "CO2", 39.0),
            item_L_g(R([(4, "Fe"), (3, "O2")], [(2, "Fe2O3")]), "O2", "Fe2O3", 33.6),
            item_g_g(R([(1, "N2"), (3, "H2")], [(2, "NH3")]), "H2", "NH3", 6.00),
            item_g_L(R([(1, "C3H8"), (5, "O2")], [(3, "CO2"), (4, "H2O")]), "C3H8", "CO2", 22.0),
            item_particles(R([(2, "CO"), (1, "O2")], [(2, "CO2")]), "CO", 5, "O2", 3, figpath, 5),
            item_ion("Na", 11, 1, "Sodium", "chlorine", "sodium chloride, NaCl"),
            item_limiting(R([(2, "Mg"), (1, "O2")], [(2, "MgO")]), "Mg", 6.00, "O2", 3.00),
            item_pct(R([(2, "Na"), (1, "Cl2")], [(2, "NaCl")]), "Na", "NaCl", 11.5, 25.0),
        ]
    for it in items:
        assert len(it["wrong"]) == 3 and len({it["right"], *it["wrong"]}) == 4, it
    return items


# ---------------------------------------------------------------- free response data
# Q1: the lab (a tablet of a carbonate or bicarbonate drops into acid in an open cup; the mass lost is CO2).
LABS = {
    "A": dict(name="an Alka-Seltzer tablet", sample="the tablet", active="NaHCO3", acid="vinegar (CH₃COOH)",
              eq="NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂", cup="vinegar", mass=3.302, cup_v=78.420, co2=0.962, err="d"),
    "B": dict(name="an antacid tablet", sample="the tablet", active="NaHCO3", acid="hydrochloric acid",
              eq="NaHCO₃ + HCl → NaCl + H₂O + CO₂", cup="hydrochloric acid", mass=2.150, cup_v=64.182, co2=0.690, err="w"),
    "C": dict(name="an effervescent tablet", sample="the tablet", active="NaHCO3", acid="vinegar (CH₃COOH)",
              eq="NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂", cup="vinegar", mass=3.050, cup_v=71.563, co2=0.870, err="s"),
    "D": dict(name="a fizzing tablet", sample="the tablet", active="NaHCO3", acid="hydrochloric acid",
              eq="NaHCO₃ + HCl → NaCl + H₂O + CO₂", cup="hydrochloric acid", mass=1.904, cup_v=69.371, co2=0.640, err="d"),
}
ERRORS = {   # (statement, effect, explanation)
    "d": ("Some of the CO₂ stays dissolved in the liquid instead of escaping.", "too low",
          "Less mass is lost than the CO₂ actually made, so the calculated moles, mass and percent of the compound are all too low."),
    "w": ("Some water vapor escapes from the cup along with the CO₂.", "too high",
          "The measured mass loss is larger than the CO₂ alone, so the calculated moles, mass and percent are too high."),
    "s": ("A few drops of liquid spatter out of the cup as the tablet fizzes.", "too high",
          "The lost drops add to the mass loss, which is then credited to CO₂, so the calculated percent is too high."),
}


def lab_data(v):
    L = LABS[v]
    f = L["active"]
    before = round(L["cup_v"] + L["mass"], 3)
    after = round(before - L["co2"], 3)
    co2 = round(before - after, 3)
    mol = co2 / mm("CO2")
    g = mol * mm(f)                              # 1 mol carbonate : 1 mol CO2
    pct = 100 * g / L["mass"]
    liters = mol * VM
    assert 25 < pct < 95, (v, pct)
    return dict(L, before=before, after=after, co2=co2, mol=mol, g=g, pct=pct, liters=liters, M=mm(f))


# Q2: BCA table, percent yield, excess left over.
BCA_FR = {
    "A": dict(eq=([(2, "Al"), (3, "CuSO4")], [(1, "Al2(SO4)3"), (3, "Cu")]), g={"Al": 2.70, "CuSO4": 20.0}, prod="Cu", actual=6.50,
              story="Aluminum foil is placed in a copper(II) sulfate solution, and solid copper forms."),
    "B": dict(eq=([(3, "Mg"), (2, "FeCl3")], [(3, "MgCl2"), (2, "Fe")]), g={"Mg": 4.86, "FeCl3": 16.0}, prod="Fe", actual=4.40,
              story="Magnesium ribbon is placed in an iron(III) chloride solution, and solid iron forms."),
    "C": dict(eq=([(2, "Na3PO4"), (3, "CaCl2")], [(1, "Ca3(PO4)2"), (6, "NaCl")]), g={"Na3PO4": 8.20, "CaCl2": 9.99}, prod="Ca3(PO4)2", actual=6.50,
              story="Sodium phosphate solution is mixed with calcium chloride solution, and a white solid precipitates."),
    "D": dict(eq=([(2, "Al"), (3, "Cl2")], [(2, "AlCl3")]), g={"Al": 5.40, "Cl2": 18.0}, prod="AlCl3", actual=19.0,
              story="Aluminum metal burns in chlorine gas, and a white solid forms."),
}


def bca_data(v):
    d = BCA_FR[v]
    left, right = d["eq"]
    eq = [(c, f, "R") for c, f in left] + [(c, f, "P") for c, f in right]
    before = {f: d["g"][f] / mm(f) for _, f in left}
    rx = Rxn(eq, before)
    theo = rx.get(d["prod"])["after"] * mm(d["prod"])
    pct = 100 * d["actual"] / theo
    ex = rx.excess()[0]
    assert len(rx.excess()) == 1 and 70 < pct < 95, (v, pct)
    ex_left_g = ex["after"] * mm(ex["f"])
    return dict(d, rx=rx, theo=theo, pct=pct, ex=ex, ex_left_g=ex_left_g,
                text=eq_text(left, right))


if __name__ == "__main__":
    for v in VERSIONS:
        print("=== MC", v)
        for k, it in enumerate(mc_version(v), 1):
            print(k, it["q"][:110], "->", it["right"], "|", it["wrong"])
        L = lab_data(v)
        print("LAB", v, "co2", L["co2"], "mol", sf(L["mol"], 3), "g", sf(L["g"], 3), "pct", sf(L["pct"], 3), "L", sf(L["liters"], 3))
        b = bca_data(v)
        print("BCA", v, b["text"], "lim", b["rx"].lim["f"], "theo", sf(b["theo"], 3), "pct", sf(b["pct"], 3), "excess", b["ex"]["f"], sf(b["ex_left_g"], 3))
