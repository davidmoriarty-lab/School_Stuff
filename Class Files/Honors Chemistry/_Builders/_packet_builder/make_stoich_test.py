"""Builds the Unit 6 (Stoichiometry) sample test: a student copy and a teacher key.

Format follows the Unit 5 sample test: Part I = 20 multiple choice (1 pt each, two columns, pages 1-2),
Part II = 3 free-response questions (44 pts) on pages 3-4 (the front and back of one sheet).
Every answer is computed here (atomic masses to 0.01 g/mol, 22.4 L/mol at STP) with the BCA engine from make_stoich.py,
and the asserts at the bottom fail if a keyed answer is not the unique best choice.   python3 make_stoich_test.py
"""
import os, sys, random
sys.path.insert(0, os.path.dirname(__file__))
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle
from docx.shared import Pt, Inches
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ROW_HEIGHT_RULE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from make_unit5_test import (new_doc, set_cols, run, rich, fmt, shade, rule, footer)
from make_stoich import Rxn, fm, grams, mm_exact, sf, VM
import build_moles as B

HERE = os.path.dirname(os.path.abspath(__file__))
import paths as _paths
OUT = _paths.out(6, "Sample Tests")
IMG = os.path.join(HERE, "img")
os.makedirs(IMG, exist_ok=True)
MASS = B.MASS
SUBS = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")


def F(s):
    out, prev = "", ""
    for ch in s:
        out += ch.translate(SUBS) if ch.isdigit() and (prev.isalpha() or prev == ")" or prev in "₀₁₂₃₄₅₆₇₈₉") else ch
        prev = ch
    return out


# ============================================================ figures (item 9: particle diagram, item 14: graph)
def particle_figure(path):
    fig, ax = plt.subplots(figsize=(3.3, 1.9))
    ax.set_xlim(0, 10); ax.set_ylim(-1.6, 6); ax.set_aspect("equal"); ax.axis("off")
    ax.add_patch(Rectangle((0.1, 0.4), 9.8, 5.4, fill=False, ec="black", lw=1.6))
    n2 = [(1.6, 4.7, 20), (4.9, 4.8, 110), (8.0, 4.4, 60), (3.3, 2.0, 160)]
    h2 = [(0.9, 2.8, 30), (2.4, 3.4, 100), (5.9, 3.5, 10), (7.6, 2.8, 140), (1.5, 1.1, 70),
          (5.0, 2.2, 120), (6.5, 1.3, 20), (8.5, 1.5, 100), (4.1, 1.1, 60)]
    import math
    for x, y, a in n2:                                  # N2: two blue atoms
        for s in (-1, 1):
            ax.add_patch(Circle((x + s * 0.3 * math.cos(math.radians(a)), y + s * 0.3 * math.sin(math.radians(a))), 0.36, fc="#4263EB", ec="black", lw=0.8))
    for x, y, a in h2:                                  # H2: two small white atoms
        for s in (-1, 1):
            ax.add_patch(Circle((x + s * 0.2 * math.cos(math.radians(a)), y + s * 0.2 * math.sin(math.radians(a))), 0.24, fc="white", ec="black", lw=0.8))
    ax.add_patch(Circle((1.0, -0.8), 0.36, fc="#4263EB", ec="black", lw=0.8)); ax.add_patch(Circle((1.6, -0.8), 0.36, fc="#4263EB", ec="black", lw=0.8))
    ax.text(2.1, -0.8, "= N₂", va="center", fontsize=9)
    ax.add_patch(Circle((5.3, -0.8), 0.24, fc="white", ec="black", lw=0.8)); ax.add_patch(Circle((5.7, -0.8), 0.24, fc="white", ec="black", lw=0.8))
    ax.text(6.2, -0.8, "= H₂", va="center", fontsize=9)
    fig.savefig(path, dpi=250, bbox_inches="tight", facecolor="white"); plt.close(fig)
    return len(n2), len(h2)


def graph_figure(path):
    fig, ax = plt.subplots(figsize=(3.1, 2.0))
    ax.plot([0, 6, 12], [0, 9, 9], color="black", lw=2)
    ax.plot([6, 6], [0, 9], color="gray", lw=0.8, ls="--")
    ax.set_xlim(0, 12.5); ax.set_ylim(0, 11)
    ax.set_xlabel("Mass of reactant A added (g)", fontsize=8.5)
    ax.set_ylabel("Mass of product (g)", fontsize=8.5)
    ax.set_xticks([]); ax.set_yticks([])
    ax.text(6.2, 0.4, "P", fontsize=9)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    fig.tight_layout(); fig.savefig(path, dpi=250, facecolor="white"); plt.close(fig)


NPART_N2, NPART_H2 = particle_figure(os.path.join(IMG, "stoich_test_particles.png"))
graph_figure(os.path.join(IMG, "stoich_test_graph.png"))
assert (NPART_N2, NPART_H2) == (4, 9)

# ============================================================ computed values (Part I)
# 2: N2 + 3H2 -> 2NH3, 4.5 mol H2 -> NH3
q2 = 4.5 * 2 / 3
# 3: 4Fe + 3O2 -> 2Fe2O3, 11.17 g Fe -> g Fe2O3
n_fe = 11.17 / MASS["Fe"]
q3 = n_fe * 2 / 4 * mm_exact("Fe2O3")
# 4: 2KClO3 -> 2KCl + 3O2, 0.200 mol KClO3 -> L O2
q4 = 0.200 * 3 / 2 * VM
# 7: CH4 + 2O2 -> CO2 + 2H2O, 1.5 mol CH4 and 2.5 mol O2
r7 = Rxn([(1, "CH4", "R"), (2, "O2", "R"), (1, "CO2", "P"), (2, "H2O", "P")], {"CH4": 1.5, "O2": 2.5})
assert r7.lim["f"] == "O2"
# 8, 12, 13: 2Na + Cl2 -> 2NaCl, 10.0 g each
r8 = Rxn([(2, "Na", "R"), (1, "Cl2", "R"), (2, "NaCl", "P")], {"Na": 10.0 / MASS["Na"], "Cl2": 10.0 / mm_exact("Cl2")})
assert r8.lim["f"] == "Cl2"
q12 = grams(r8.get("NaCl")["after"], "NaCl")
q13 = grams(r8.get("Na")["after"], "Na")
# 10, 11: 2Al + 3Cl2 -> 2AlCl3, 0.60 mol Al and 0.75 mol Cl2
r10 = Rxn([(2, "Al", "R"), (3, "Cl2", "R"), (2, "AlCl3", "P")], {"Al": 0.60, "Cl2": 0.75})
assert r10.lim["f"] == "Cl2" and abs(r10.get("Al")["after"] - 0.10) < 1e-9 and abs(r10.get("AlCl3")["after"] - 0.50) < 1e-9
# 15, 16: percent yield
q15 = 100 * 9.30 / 12.4
q16 = 6.50 * 0.820
# 20: Mg + 2HCl -> MgCl2 + H2, 4.86 g Mg, actual 4.00 L H2 at STP
theo20 = 4.86 / MASS["Mg"] * VM
q20 = 100 * 4.00 / theo20
assert abs(q15 - 75.0) < 1e-9

# ============================================================ Part I items: (question, correct, [3 wrong], explanation, figure or None)
MC = [
    ("In the balanced equation 4Al + 3O₂ → 2Al₂O₃, the coefficients tell us that…",
     "4 mol of Al react with 3 mol of O₂ to form 2 mol of Al₂O₃",
     ["4 g of Al react with 3 g of O₂ to form 2 g of Al₂O₃", "each formula contains 4 Al atoms, 3 O atoms and 2 Al₂O₃ units",
      "Al is the limiting reactant"],
     "Coefficients give mole ratios (not masses).", None),
    ("For N₂ + 3H₂ → 2NH₃, how many moles of NH₃ form from 4.5 mol H₂ (with plenty of N₂)?",
     sf(q2, 2) + " mol", [sf(4.5 * 3 / 2, 3) + " mol", "4.5 mol", sf(4.5 / 3, 2) + " mol"],
     "4.5 mol H₂ × (2 mol NH₃ / 3 mol H₂) = 3.0 mol.", None),
    ("For 4Fe + 3O₂ → 2Fe₂O₃, what mass of Fe₂O₃ forms from 11.17 g of Fe (with plenty of O₂)?",
     sf(q3, 3) + " g", [sf(n_fe * mm_exact("Fe2O3"), 3) + " g", sf(n_fe * 4 / 2 * mm_exact("Fe2O3"), 3) + " g", sf(q3 / 2, 3) + " g"],
     "11.17 g ÷ 55.85 = 0.2000 mol Fe → × (2/4) = 0.1000 mol Fe₂O₃ × 159.70 g/mol = 16.0 g.", None),
    ("For 2KClO₃ → 2KCl + 3O₂, how many liters of O₂ at STP form from 0.200 mol KClO₃?",
     sf(q4, 3) + " L", [sf(0.200 * VM, 3) + " L", sf(0.200 * 2 / 3 * VM, 3) + " L", sf(0.200 * 3 * VM, 3) + " L"],
     "0.200 mol × (3 mol O₂ / 2 mol KClO₃) = 0.300 mol O₂ × 22.4 L/mol = 6.72 L.", None),
    ("For C₃H₈ + 5O₂ → 3CO₂ + 4H₂O, a student finds grams of CO₂ from grams of C₃H₈ by writing: "
     "g C₃H₈ × (1 mol C₃H₈ / 44.11 g) × (44.01 g CO₂ / 1 mol CO₂). What did the student leave out?",
     "the mole ratio, 3 mol CO₂ / 1 mol C₃H₈", ["Avogadro’s number", "the volume of gas at STP, 22.4 L/mol", "the mass of O₂ that reacts"],
     "Moles of C₃H₈ must be converted to moles of CO₂ with the mole ratio before converting to grams.", None),
    ("In a BCA table, what does the “mol rxn” of a reactant tell you?",
     "How many times the reaction can run with that reactant (moles ÷ coefficient). The smaller value is limiting.",
     ["The moles of that reactant left over after the reaction", "The mass of that reactant, in grams, divided by its coefficient",
      "The moles of product that form from that reactant"],
     "mol rxn = starting moles ÷ coefficient. The reactant with the smallest mol rxn limits the reaction.", None),
    ("For CH₄ + 2O₂ → CO₂ + 2H₂O, a mixture contains 1.5 mol CH₄ and 2.5 mol O₂. Which is the limiting reactant?",
     "O₂", ["CH₄", "Neither; both are used up completely", "It cannot be determined without masses"],
     "mol rxn: CH₄ = 1.5 ÷ 1 = 1.5; O₂ = 2.5 ÷ 2 = %s. O₂ is smaller, so it limits (even though 2.5 mol is more than 1.5 mol)." % sf(2.5 / 2, 3), None),
    ("For 2Na + Cl₂ → 2NaCl, a student reacts 10.0 g of Na with 10.0 g of Cl₂. Which is the limiting reactant?",
     "Cl₂", ["Na", "Neither; the masses are equal", "Both are limiting"],
     "Na: %s mol ÷ 2 = %s;  Cl₂: %s mol ÷ 1 = %s. Cl₂ has the smaller mol rxn." % (
         sf(r8.get("Na")["before"], 3), sf(r8.get("Na")["rxn"], 3), sf(r8.get("Cl2")["before"], 3), sf(r8.get("Cl2")["rxn"], 3)), None),
    ("The box shows a mixture of N₂ and H₂. The reaction is N₂ + 3H₂ → 2NH₃. Which reactant is limiting?",
     "H₂", ["N₂", "Neither; the box is balanced", "It cannot be determined without masses"],
     "4 N₂ would need 12 H₂, but only 9 H₂ are present. mol rxn: N₂ = 4 ÷ 1 = 4; H₂ = 9 ÷ 3 = 3. H₂ is smaller, so H₂ limits, even though there are more H₂ particles.", "particles"),
    ("For 2Al + 3Cl₂ → 2AlCl₃, a student starts with 0.60 mol Al and 0.75 mol Cl₂. How many moles of the excess reactant remain after the reaction?",
     "0.10 mol Al", ["0.15 mol Cl₂", "0.30 mol Al", "0 mol; both are used up"],
     "mol rxn: Al = 0.30, Cl₂ = 0.25 → Cl₂ limits, x = 0.25. Al used = 2(0.25) = 0.50, so Al left = 0.60 − 0.50 = 0.10 mol.", None),
    ("Using the same data (0.60 mol Al and 0.75 mol Cl₂), how many moles of AlCl₃ form?",
     "0.50 mol", ["0.60 mol", "0.75 mol", "0.25 mol"],
     "x = 0.25 (from Cl₂); AlCl₃ = 2(0.25) = 0.50 mol.", None),
    ("In question 8 (10.0 g Na and 10.0 g Cl₂), what mass of NaCl forms?",
     sf(q12, 3) + " g", [sf(r8.get("Na")["before"] * mm_exact("NaCl"), 3) + " g", "20.0 g", sf(q12 / 2, 3) + " g"],
     "Cl₂ is limiting: %s mol Cl₂ × (2 mol NaCl / 1 mol Cl₂) = %s mol × 58.44 g/mol = %s g." % (
         sf(r8.get("Cl2")["before"], 3), sf(r8.get("NaCl")["after"], 3), sf(q12, 3)), None),
    ("In question 8, what mass of the excess reactant remains?",
     sf(q13, 3) + " g Na", [sf(10.0 - q13, 3) + " g Na", sf(r8.get("Na")["after"], 3) + " g Na", "0 g"],
     "Na used = 2(%s) = %s mol; Na left = %s − %s = %s mol × 22.99 g/mol = %s g." % (
         sf(r8.get("Cl2")["rxn"], 3), sf(2 * r8.get("Cl2")["rxn"], 3), sf(r8.get("Na")["before"], 3), sf(2 * r8.get("Cl2")["rxn"], 3),
         sf(r8.get("Na")["after"], 3), sf(q13, 3)), None),
    ("A student adds more and more reactant A to a fixed amount of reactant B and plots the mass of product. What does the flat part of the graph (right of point P) mean?",
     "Reactant B is now the limiting reactant; the extra A is in excess.",
     ["Reactant A is limiting and is being used up completely", "Both reactants are in excess", "The percent yield has dropped to zero"],
     "To the left of P the product rises because A limits. At P both are used up exactly; beyond P, B limits and more A cannot make more product.", "graph"),
    ("A reaction has a theoretical yield of 12.4 g. The student collects 9.30 g. What is the percent yield?",
     sf(q15, 3) + "%", [sf(100 * 12.4 / 9.30, 3) + "%", sf(100 - q15, 3) + "%", sf(12.4 - 9.30, 3) + "%"],
     "9.30 ÷ 12.4 × 100 = 75.0%.", None),
    ("The theoretical yield is 6.50 g and the percent yield is 82.0%. What is the actual yield?",
     sf(q16, 3) + " g", [sf(6.50 / 0.820, 3) + " g", "6.50 g", sf(6.50 * 0.18, 3) + " g"],
     "6.50 g × 0.820 = 5.33 g.", None),
    ("A student calculates a percent yield of 108%. What is the most likely cause?",
     "The product was still wet or impure when it was weighed.", ["Some product was left behind on the filter paper.",
      "Not all of the limiting reactant reacted.", "The student used too little of the excess reactant."],
     "A yield above 100% means the measured mass is too large: water or impurities add mass.", None),
    ("Which lab error would lower the actual yield of a precipitate?",
     "Some solid was left behind in the beaker when it was poured into the filter.", ["The precipitate was weighed before it was fully dry.",
      "The filter paper was weighed with the precipitate and not subtracted.", "More of the excess reactant was added."],
     "Product lost in transfer lowers the mass collected. The other errors raise the mass or have no effect on the yield.", None),
    ("Magnesium reacts with oxygen to form magnesium oxide, MgO. Which electron configuration represents the magnesium ion in the product?",
     "1s²2s²2p⁶", ["1s²2s²2p⁶3s²", "1s²2s²2p⁶3s¹", "1s²2s²2p⁴"],
     "Mg loses its two 3s electrons to form Mg²⁺, which has the neon configuration 1s²2s²2p⁶.", None),
    ("For Mg + 2HCl → MgCl₂ + H₂, a student reacts 4.86 g of Mg with excess HCl and collects 4.00 L of H₂ at STP. What is the percent yield?",
     sf(q20, 3) + "%", [sf(100 * theo20 / 4.00, 3) + "%", sf(100 * 4.00 / (2 * theo20), 3) + "%", sf(100 - q20, 3) + "%"],
     "4.86 g ÷ 24.31 = 0.200 mol Mg → 0.200 mol H₂ × 22.4 = %s L (theoretical). 4.00 ÷ %s × 100 = %s%%." % (sf(theo20, 3), sf(theo20, 3), sf(q20, 3)), None),
]
assert len(MC) == 20
for q, right, wrong, why, fig in MC:
    assert len(wrong) == 3 and len(set(wrong + [right])) == 4, (q, right, wrong)

# spread the correct letters A-D five times each, with no three in a row
_rnd = random.Random(6)
SCHED = list("ABCD" * 5)
while True:
    _rnd.shuffle(SCHED)
    if all(not (SCHED[i] == SCHED[i + 1] == SCHED[i + 2]) for i in range(18)):
        break
POS = ["ABCD".index(c) for c in SCHED]


def choices(i):
    q, right, wrong, why, fig = MC[i]
    lst = list(wrong)
    lst.insert(POS[i], right)
    return lst


# ============================================================ Part II computed values
# FR 1: Fe2O3 + 3CO -> 2Fe + 3CO2, 20.0 g Fe2O3 and 15.0 g CO
rx1 = Rxn([(1, "Fe2O3", "R"), (3, "CO", "R"), (2, "Fe", "P"), (3, "CO2", "P")],
          {"Fe2O3": 20.0 / mm_exact("Fe2O3"), "CO": 15.0 / mm_exact("CO")})
assert rx1.lim["f"] == "Fe2O3"
fe_g = grams(rx1.get("Fe")["after"], "Fe")
co_left = grams(rx1.get("CO")["after"], "CO")
# FR 2: BaCl2 + Na2SO4 -> BaSO4 + 2NaCl
M_BACL2, M_NA2SO4, M_PAPER, M_BOTH = 4.17, 3.55, 0.92, 4.97
rx2 = Rxn([(1, "BaCl2", "R"), (1, "Na2SO4", "R"), (1, "BaSO4", "P"), (2, "NaCl", "P")],
          {"BaCl2": M_BACL2 / mm_exact("BaCl2"), "Na2SO4": M_NA2SO4 / mm_exact("Na2SO4")})
assert rx2.lim["f"] == "BaCl2"
theo2 = grams(rx2.get("BaSO4")["after"], "BaSO4")
act2 = M_BOTH - M_PAPER
pct2 = 100 * act2 / theo2
assert 80 < pct2 < 95
# FR 3: 2Mg + O2 -> 2MgO, 5.00 g Mg and 2.80 L O2 at STP
rx3 = Rxn([(2, "Mg", "R"), (1, "O2", "R"), (2, "MgO", "P")], {"Mg": 5.00 / MASS["Mg"], "O2": 2.80 / VM})
assert rx3.lim["f"] == "Mg"
mgo_g = grams(rx3.get("MgO")["after"], "MgO")
o2_left_L = rx3.get("O2")["after"] * VM
o2_mass = 2.80 / VM * mm_exact("O2")
assert o2_mass < 5.00                       # the trap: O2 has the smaller mass but is not limiting


# ============================================================ docx helpers for this test
def cell_text(cell, text, size=9, bold=False, center=True):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = p.paragraph_format.space_after = Pt(0)
    if center:
        p.alignment = 1
    run(p, text, size, bold=bold)


def shade_cell(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), fill)
    tcPr.append(sh)


def bca_table(d, rx, header="filled", filled=False, row_h=0.28, first_w=1.25, indent=0.3):
    """A BCA table.  header: 'filled' shows each formula with its coefficient; 'blank' leaves the header for the student.
    filled=True fills every cell with the computed value (teacher key)."""
    n = len(rx.sp)
    t = d.add_table(rows=5, cols=n + 1)
    t.style = "Table Grid"
    t.autofit = False
    labels = ["", "Before (mol)", "mol rxn", "Change (mol)", "After (mol)"]
    widths = [first_w] + [(6.6 - indent - first_w) / n] * n
    for r in range(5):
        row = t.rows[r]
        row.height = Inches(row_h)
        row.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        for c in range(n + 1):
            row.cells[c].width = Inches(widths[c])
    for r in range(5):
        cell_text(t.rows[r].cells[0], labels[r], 9, bold=True, center=False)
        shade_cell(t.rows[r].cells[0], "EDEDED")
    for c, sp in enumerate(rx.sp, 1):
        cell = t.rows[0].cells[c]
        if header == "filled":
            cell_text(cell, "%s  (%d)" % (F(sp["f"]) if False else pretty(sp["f"]), sp["coef"]), 9.5, bold=True)
        else:
            cell_text(cell, "", 9)
        shade_cell(cell, "EDEDED")
        if filled:
            R = sp["role"] == "R"
            vals = [fm(sp["before"]), fm(sp["rxn"]) if R else "—",
                    ("−" if R else "+") + fm(abs(sp["change"])), fm(sp["after"])]
            for r, v in enumerate(vals, 1):
                cell_text(t.rows[r].cells[c], v, 9.5, bold=(r == 4 or (r == 2 and sp is rx.lim)))
                shade_cell(t.rows[r].cells[c], "D9D9D9")
        else:
            for r in range(1, 5):
                cell_text(t.rows[r].cells[c], "—" if (r == 2 and sp["role"] == "P") else "", 9)
    if header == "blank" and filled:
        for c, sp in enumerate(rx.sp, 1):
            cell_text(t.rows[0].cells[c], "%s  (%d)" % (pretty(sp["f"]), sp["coef"]), 9.5, bold=True)
            shade_cell(t.rows[0].cells[c], "D9D9D9")
    # indent the table to line up with the question parts
    tblPr = t._tbl.tblPr
    ind = OxmlElement("w:tblInd")
    ind.set(qn("w:w"), str(int(indent * 1440))); ind.set(qn("w:type"), "dxa")
    tblPr.append(ind)
    return t


def pretty(formula):
    return B.pretty(formula)


def space(d, h):
    p = fmt(d.add_paragraph(), after=0)
    p.paragraph_format.line_spacing = Pt(max(h * 72, 6))
    run(p, " ", 2)
    return p


# ============================================================ FRQ definitions
# (label, text, answer lines (list of str) or None, work space in inches)
FR1_TITLE = "1) Limiting reactant. Iron is made in a blast furnace by the reaction  Fe₂O₃ + 3CO → 2Fe + 3CO₂.  A furnace is loaded with 20.0 g of Fe₂O₃ and 15.0 g of CO.  (14 pts)"
FR2_TITLE = ("2) Lab: precipitation of barium sulfate.  A student mixes an aqueous solution containing barium chloride with an aqueous solution "
             "containing sodium sulfate. A white solid forms. The solid is filtered, dried and weighed.  (18 pts)")
FR3_TITLE = "3) Gas and mass.  Magnesium burns in oxygen:  2Mg + O₂ → 2MgO.  A sealed flask contains 5.00 g of Mg and 2.80 L of O₂ gas at STP.  (12 pts)"


def fr1_parts():
    return [
        ("a.", "Convert each reactant to moles. (2 pts)", [
            "Fe₂O₃: 20.0 g ÷ 159.70 g/mol = **%s mol**;   CO: 15.0 g ÷ 28.01 g/mol = **%s mol**" % (
                sf(rx1.get("Fe2O3")["before"], 3), sf(rx1.get("CO")["before"], 3))], 0.6),
        ("b.", "Complete the BCA table. Include the mol rxn row. (6 pts)", None, 0),
        ("c.", "Identify the limiting reactant and justify it with your table. (1 pt)", [
            "**Fe₂O₃** is limiting: its mol rxn (%s) is smaller than CO’s (%s)." % (sf(rx1.get("Fe2O3")["rxn"], 3), sf(rx1.get("CO")["rxn"], 3))], 0.3),
        ("d.", "Calculate the mass of iron produced. (2 pts)", [
            "%s mol Fe × 55.85 g/mol = **%s g Fe**" % (sf(rx1.get("Fe")["after"], 3), sf(fe_g, 3))], 0.45),
        ("e.", "Calculate the mass of the excess reactant that remains. (3 pts)", [
            "CO left = %s mol (After row) × 28.01 g/mol = **%s g CO**" % (sf(rx1.get("CO")["after"], 3), sf(co_left, 3))], 0.6),
    ]


def fr2_parts():
    return [
        ("a.", "Write the balanced equation for the reaction, including states. (3 pts)", [
            "**BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s) + 2NaCl(aq)**   (1 pt each: correct formulas, balanced, states)"], 0.5),
        ("b.", "Calculate the moles of each reactant. (2 pts)", [
            "BaCl₂: 4.17 g ÷ 208.23 g/mol = **%s mol**;   Na₂SO₄: 3.55 g ÷ 142.04 g/mol = **%s mol**" % (
                sf(rx2.get("BaCl2")["before"], 3), sf(rx2.get("Na2SO4")["before"], 3))], 0.6),
        ("c.", "Complete the BCA table for the reaction. Write each substance and its coefficient from your equation in the top row. (5 pts)", None, 0),
        ("d.", "Identify the limiting reactant. (1 pt)", [
            "**BaCl₂** (mol rxn %s < %s)" % (sf(rx2.get("BaCl2")["rxn"], 3), sf(rx2.get("Na2SO4")["rxn"], 3))], 0.3),
        ("e.", "Calculate the theoretical yield of BaSO₄ in grams. (2 pts)", [
            "%s mol BaSO₄ × 233.39 g/mol = **%s g**" % (sf(rx2.get("BaSO4")["after"], 3), sf(theo2, 3))], 0.45),
        ("f.", "Use the data to find the actual yield. (1 pt)", [
            "4.97 g − 0.92 g = **%s g BaSO₄**" % sf(act2, 3)], 0.3),
        ("g.", "Calculate the percent yield. (2 pts)", [
            "%s g ÷ %s g × 100 = **%s%%**" % (sf(act2, 3), sf(theo2, 3), sf(pct2, 3))], 0.45),
        ("h.", "Give one reason the percent yield is less than 100%. (2 pts)", [
            "Any one: some solid stayed on the glassware or filter paper; some precipitate passed through the filter; the reaction did not go to completion. "
            "(Not acceptable: “human error” without a specific cause.)"], 0.5),
    ]


def fr3_parts():
    return [
        ("a.", "Complete the BCA table in moles. (5 pts)", None, 0),
        ("b.", "Identify the limiting reactant. (1 pt)", [
            "**Mg** is limiting: its mol rxn (%s) is smaller than O₂’s (%s)." % (sf(rx3.get("Mg")["rxn"], 3), sf(rx3.get("O2")["rxn"], 3))], 0.3),
        ("c.", "Calculate the mass of MgO produced. (2 pts)", [
            "%s mol MgO × 40.31 g/mol = **%s g MgO**" % (sf(rx3.get("MgO")["after"], 3), sf(mgo_g, 3))], 0.45),
        ("d.", "What volume of the excess reactant remains at STP? (2 pts)", [
            "O₂ left = %s mol × 22.4 L/mol = **%s L O₂**" % (sf(rx3.get("O2")["after"], 3), sf(o2_left_L, 3))], 0.45),
        ("e.", "A classmate says, “O₂ is the limiting reactant because 2.80 L of O₂ has less mass than 5.00 g of Mg.” Use your table to explain why this reasoning is wrong. (2 pts)", [
            "2.80 L O₂ = %s mol × 32.00 g/mol = %s g, which is less than 5.00 g, so the classmate’s numbers are right. But the limiting reactant "
            "depends on moles ÷ coefficient, not mass: Mg needs 2 mol for every 1 mol O₂, so its mol rxn is %s, which is smaller than O₂’s %s." % (
                sf(2.80 / VM, 3), sf(o2_mass, 3), sf(rx3.get("Mg")["rxn"], 3), sf(rx3.get("O2")["rxn"], 3))], 0.75),
    ]


def data_table(d, rows, indent=0.3):
    t = d.add_table(rows=len(rows), cols=2)
    t.style = "Table Grid"
    t.autofit = False
    for r, (a, b) in enumerate(rows):
        cell_text(t.rows[r].cells[0], a, 9.5, bold=False, center=False)
        cell_text(t.rows[r].cells[1], b, 9.5, bold=True)
        t.rows[r].cells[0].width = Inches(3.7)
        t.rows[r].cells[1].width = Inches(1.3)
        shade_cell(t.rows[r].cells[0], "F4F4F4")
    ind = OxmlElement("w:tblInd")
    ind.set(qn("w:w"), str(int(indent * 1440))); ind.set(qn("w:type"), "dxa")
    t._tbl.tblPr.append(ind)
    return t


ATOMIC = ("Atomic masses (g/mol): H 1.01, C 12.01, O 16.00, Na 22.99, Mg 24.31, Al 26.98, S 32.06, Cl 35.45, K 39.10, Fe 55.85, Ba 137.33.   "
          "At STP, 1 mol of gas = 22.4 L.")


def part_lines(d, parts, key, fs=10):
    for lab, text, ans, h in parts:
        p = fmt(d.add_paragraph(), before=2, after=0, left=0.3, hang=0.3, keep=True)
        run(p, lab + "\t" + text, fs if not key else 9)
        if ans is None:
            continue
        if key:
            for line in ans:
                p = fmt(d.add_paragraph(), left=0.3, after=0)
                shade(p, "F2F2F2")
                rich(p, line, 9)
        else:
            space(d, h)


def frq_block(d, key):
    """The three free-response questions.  The BCA tables are blank in the student copy and filled in the key."""
    fs = 10
    p = fmt(d.add_paragraph(), before=0, after=1, keep=True)
    run(p, "Part II: Free Response (44 points)", 12, bold=True)
    # question 1
    p = fmt(d.add_paragraph(), before=2, after=1, keep=True); run(p, FR1_TITLE, 10, bold=True)
    for lab, text, ans, h in fr1_parts():
        part_lines(d, [(lab, text, ans, h)], key)
        if lab == "b.":
            bca_table(d, rx1, header="filled", filled=key)
            space(d, 0.03)
    # question 2
    p = fmt(d.add_paragraph(), before=4, after=1, keep=True); run(p, FR2_TITLE, 10, bold=True)
    p = fmt(d.add_paragraph(), before=1, after=1, left=0.3, keep=True); run(p, "Data collected:", 9.5, italic=True)
    data_table(d, [("Mass of barium chloride in the solution", "4.17 g"), ("Mass of sodium sulfate in the solution", "3.55 g"),
                   ("Mass of dry filter paper", "0.92 g"), ("Mass of filter paper + dry barium sulfate", "4.97 g")])
    space(d, 0.03)
    for lab, text, ans, h in fr2_parts():
        part_lines(d, [(lab, text, ans, h)], key)
        if lab == "c.":
            bca_table(d, rx2, header="blank", filled=key)
            space(d, 0.03)
    # question 3
    p = fmt(d.add_paragraph(), before=4, after=1, keep=True); run(p, FR3_TITLE, 10, bold=True)
    for lab, text, ans, h in fr3_parts():
        part_lines(d, [(lab, text, ans, h)], key)
        if lab == "a.":
            bca_table(d, rx3, header="filled", filled=key)
            space(d, 0.03)


# ============================================================ student / key builders
def build_student():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Sample Test")
    p = fmt(d.add_paragraph(), after=2); run(p, "Stoichiometry Unit: Sample Test", 17, bold=True)
    p = fmt(d.add_paragraph(), after=2); run(p, "Name: ______________________________      Pd: ______", 10.5)
    p = fmt(d.add_paragraph(), after=3)
    run(p, "Bring a calculator. Show your setup with units for every calculation. Part I is worth 1 point per question (20 points). "
           "Part II is on pages 3 and 4 (44 points).", 9, color="555555")
    p = fmt(d.add_paragraph(), after=3)
    run(p, ATOMIC, 8.5, color="333333")
    rule(p)
    p = fmt(d.add_paragraph(), before=3, after=3, keep=True); run(p, "Part I: Multiple Choice", 12, bold=True)
    sec = d.add_section(WD_SECTION.CONTINUOUS)
    set_cols(sec, 2)
    for i, item in enumerate(MC):
        p = fmt(d.add_paragraph(), before=4, after=1, left=0.25, hang=0.25, keep=True)
        run(p, "%d." % (i + 1), 10, bold=True); run(p, "\t" + item[0], 10, bold=True)
        fig = item[4]
        if fig:
            pf = fmt(d.add_paragraph(), left=0.25, after=1, keep=True)
            pf.add_run().add_picture(os.path.join(IMG, "stoich_test_particles.png" if fig == "particles" else "stoich_test_graph.png"),
                                     width=Inches(2.55 if fig == "particles" else 2.35))
        for k, ch in enumerate(choices(i)):
            p = fmt(d.add_paragraph(), left=0.55, hang=0.25, keep=(k < 3))
            run(p, "%s.\t%s" % ("ABCD"[k], ch), 10)
    sec = d.add_section(WD_SECTION.NEW_PAGE)          # Part II starts on page 3 (a new-page section, not a page-break paragraph)
    set_cols(sec, 1)
    frq_block(d, key=False)
    return d


def build_key():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Sample Test  •  TEACHER KEY")
    p = fmt(d.add_paragraph(), after=2); run(p, "Stoichiometry Unit: Sample Test, TEACHER KEY", 16, bold=True)
    p = fmt(d.add_paragraph(), after=4)
    run(p, "Every value is computed in code (atomic masses to 0.01 g/mol, 22.4 L/mol at STP) with the same BCA engine used for the notes, and rounded to the "
           "sig figs of the data. Accept answers within one rounding digit if the work is correct. Points are listed in each part. "
           "The BCA tables in Part II are shown filled in (gray cells).", 9, color="555555")
    rule(p)
    p = fmt(d.add_paragraph(), before=3, after=3); run(p, "Part I: Multiple Choice (1 point each)", 12, bold=True)
    tbl = d.add_table(rows=1, cols=4)
    tbl.style = "Table Grid"
    for c, t in zip(tbl.rows[0].cells, ["#", "Ans", "Correct choice", "Why"]):
        c.text = ""
        run(c.paragraphs[0], t, 9, bold=True)
        shade_cell(c, "D9D9D9")
    for i, item in enumerate(MC):
        row = tbl.add_row().cells
        for c, t in zip(row, [str(i + 1), "ABCD"[POS[i]], item[1], item[3]]):
            c.text = ""
            run(c.paragraphs[0], t, 8.5, bold=(c is row[1]))
    tbl.autofit = False
    for col, w in zip(tbl.columns, [0.35, 0.4, 2.1, 4.45]):
        col.width = Inches(w)
    for r in tbl.rows:
        for c, w in zip(r.cells, [0.35, 0.4, 2.1, 4.45]):
            c.width = Inches(w)
    p = fmt(d.add_paragraph(), before=2, after=0)
    run(p, "Answer pattern: " + " ".join("%d%s" % (i + 1, "ABCD"[POS[i]]) for i in range(20)), 8.5, color="555555")
    p = fmt(d.add_paragraph(), before=2, after=0)
    run(p, "Topic map: 1 coefficients, 2 mole-to-mole, 3 mass-to-mass, 4 gas at STP, 5 missing step, 6 mol rxn, 7–8 limiting reactant (moles, grams), "
           "9 particle diagram, 10–11 BCA data, 12–13 product and excess in grams, 14 graph, 15–18 percent yield, 19 electron configuration, 20 percent yield with gas.",
        8.5, color="555555")
    frq_block(d, key=True)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    s = os.path.join(OUT, "Unit 6 - Stoichiometry - SAMPLE TEST.docx")
    k = os.path.join(OUT, "Unit 6 - Stoichiometry - SAMPLE TEST KEY.docx")
    build_student().save(s)
    build_key().save(k)
    print(s); print(k)
    print("answer pattern:", "".join("ABCD"[p] for p in POS))
