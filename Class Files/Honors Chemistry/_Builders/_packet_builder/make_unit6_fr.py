"""Builds the Unit 6 (Stoichiometry) one-page free-response tests: four parallel versions (A-D) plus one teacher key.

Question 1 is a lab like the Alka-Seltzer lab: a tablet fizzes in an open cup, the mass lost is CO2, and the student works from the
CO2 to the moles, mass and percent by mass of the carbonate or bicarbonate, then the gas volume at STP, then explains a source of error.
Question 2 is a BCA-table problem with the mol rxn row, the limiting reactant, theoretical yield, percent yield and the excess left over.
No percent error anywhere.  Every answer is computed in code (u6_items.py).     python3 make_unit6_fr.py
"""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from docx.enum.section import WD_SECTION
from make_unit5_test import new_doc, run, rich, fmt, shade, rule, footer
from make_stoich_test import bca_table, data_table, part_lines, space
from make_stoich import sf
import u6_items as U
import paths as _paths

# No grey shading anywhere in these documents (keeps them looking plain): turn the shared shading helpers into no-ops.
import make_stoich_test as _mst
_mst.shade_cell = lambda *a, **k: None
_mst.shade = lambda *a, **k: None
shade_cell = lambda *a, **k: None

OUT = _paths.out(6, "Free Response")
mm, pretty = U.mm, U.pretty
BCA_SPACE = 1.3     # blank room for the student's own BCA table
HSCALE = 0.7        # shrinks the work space under each part so the whole test fits on one page
ATOMIC = ("Atomic masses (g/mol): H 1.01, C 12.01, O 16.00, Na 22.99, Mg 24.31, Al 26.98, P 30.97, S 32.06, Cl 35.45, K 39.10, Ca 40.08, Fe 55.85, Cu 63.55.  "
          "1 mol gas = 22.4 L at STP.")
NAMES = {"NaHCO3": "sodium bicarbonate, NaHCO₃", "CaCO3": "calcium carbonate, CaCO₃", "KHCO3": "potassium hydrogen carbonate, KHCO₃",
         "MgCO3": "magnesium carbonate, MgCO₃"}


def q1_parts(v, L, key):
    f = L["active"]
    pf = pretty(f)
    e = U.ERRORS[L["err"]]
    return [
        ("a.", "Calculate the mass of CO₂ that escaped from the cup. (2 pts)",
         ["%s g − %s g = **%s g CO₂**" % ("%.3f" % L["before"], "%.3f" % L["after"], "%.3f" % L["co2"])], 0.3),
        ("b.", "Calculate the moles of CO₂ that were produced. (2 pts)",
         ["%s g ÷ 44.01 g/mol = **%s mol CO₂**" % ("%.3f" % L["co2"], sf(L["mol"], 3))], 0.35),
        ("c.", "Use the balanced equation to find the mass of %s in the tablet. (3 pts)" % pf,
         ["1 mol %s per 1 mol CO₂ → %s mol × %s g/mol = **%s g %s**" % (pf, sf(L["mol"], 3), sf(L["M"], 5), sf(L["g"], 3), pf)], 0.45),
        ("d.", "Calculate the percent by mass of %s in the tablet. (2 pts)" % pf,
         ["%s g ÷ %s g × 100 = **%s%%**" % (sf(L["g"], 3), "%.3f" % L["mass"], sf(L["pct"], 3))], 0.35),
        ("e.", "What volume would the CO₂ from part (b) occupy at STP? (2 pts)",
         ["%s mol × 22.4 L/mol = **%s L**" % (sf(L["mol"], 3), sf(L["liters"], 3))], 0.3),
        ("f.", "%s Will the calculated percent in part (d) be too high, too low, or unchanged? Explain. (4 pts)" % e[0],
         ["**%s.** %s" % (e[1].capitalize(), e[2])], 0.55),
    ]


def q2_parts(v, B):
    rx = B["rx"]
    left, right = B["eq"]
    a, b = left[0][1], left[1][1]
    pa, pb = pretty(a), pretty(b)
    ga, gb = B["g"][a], B["g"][b]
    prod = B["prod"]
    pp = pretty(prod)
    lim = rx.lim["f"]
    ex = B["ex"]
    return [
        ("a.", "Convert each reactant to moles. (2 pts)",
         ["%s: %s g ÷ %s g/mol = **%s mol**;   %s: %s g ÷ %s g/mol = **%s mol**" % (
             pa, sf(ga, 3), sf(mm(a), 5), sf(rx.get(a)["before"], 3), pb, sf(gb, 3), sf(mm(b), 5), sf(rx.get(b)["before"], 3))], 0.4),
        ("b.", "Set up and complete a BCA table in moles. Include the mol rxn row. (5 pts)", None, 0),
        ("c.", "Identify the limiting reactant. (1 pt)",
         ["**%s** (mol rxn %s is smaller than %s)" % (pretty(lim), sf(rx.lim["rxn"], 3), sf(rx.excess()[0]["rxn"], 3))], 0.22),
        ("d.", "Calculate the theoretical yield of %s in grams. (2 pts)" % pp,
         ["%s mol %s × %s g/mol = **%s g**" % (sf(rx.get(prod)["after"], 3), pp, sf(mm(prod), 5), sf(B["theo"], 3))], 0.35),
        ("e.", "The student collects %s g of %s. Calculate the percent yield. (2 pts)" % (sf(B["actual"], 3), pp),
         ["%s g ÷ %s g × 100 = **%s%%**" % (sf(B["actual"], 3), sf(B["theo"], 3), sf(B["pct"], 3))], 0.35),
        ("f.", "Calculate the mass of the excess reactant that remains. (3 pts)",
         ["%s left = %s mol (After row) × %s g/mol = **%s g %s**" % (pretty(ex["f"]), sf(ex["after"], 3), sf(mm(ex["f"]), 5), sf(B["ex_left_g"], 3), pretty(ex["f"]))], 0.4),
    ]


def nopts(t, key):
    """Student copies show no point values; the teacher key keeps them for grading."""
    return t if key else re.sub(r"\s*\(\d+ pts?\)", "", t)


def build(v, key=False, doc=None):
    L, B = U.lab_data(v), U.bca_data(v)
    d = doc or new_doc()
    for sec in d.sections:
        sec.top_margin = sec.bottom_margin = Inches(0.4)
    if doc is None:
        footer(d, "Honors Chemistry  •  Unit 6 Stoichiometry  •  Free Response  •  Version %s%s" % (v, "  •  TEACHER KEY" if key else ""))
    p = fmt(d.add_paragraph(), after=1)
    run(p, "Stoichiometry: Free Response", 15, bold=True)
    run(p, "     Version %s%s" % (v, "  TEACHER KEY" if key else ""), 11, bold=True, color="555555")
    if not key:
        p = fmt(d.add_paragraph(), after=1); run(p, "Name: ______________________________      Pd: ______      Date: ____________", 10)
    p = fmt(d.add_paragraph(), after=2)
    run(p, ATOMIC, 8, color="333333")
    run(p, "  Show your setup with units." if not key else "  Accept answers within one rounding digit if the work is correct. 30 points.", 8, color="555555")
    rule(p)

    # ---- question 1
    p = fmt(d.add_paragraph(), before=3, after=1, keep=True)
    run(p, nopts("1) Lab: percent of %s in a tablet.  (15 pts)" % pretty(L["active"]), key), 10, bold=True)
    p = fmt(d.add_paragraph(), after=1, keep=True)
    run(p, "A student studies %s that contains %s. A cup holds %s. The student places the cup on a balance, drops in the tablet, and records the total mass "
           "of the cup and its contents before the reaction and again after the fizzing stops. CO₂ escapes from the open cup. The reaction is  %s." % (
               L["name"], NAMES[L["active"]], L["cup"], L["eq"]), 9.5)
    data_table(d, [("Mass of the tablet", "%.3f g" % L["mass"]),
                   ("Mass of cup + %s + tablet, before the reaction" % L["cup"], "%.3f g" % L["before"]),
                   ("Mass of cup + contents, after the fizzing stops", "%.3f g" % L["after"])], indent=0.0)
    space(d, 0.02)
    part_lines(d, [(a, nopts(b, key), c, h * HSCALE) for a, b, c, h in q1_parts(v, L, key)], key, fs=9.5)

    # ---- question 2
    p = fmt(d.add_paragraph(), before=5, after=1, keep=True)
    run(p, nopts("2) BCA table.  (15 pts)", key), 10, bold=True)
    p = fmt(d.add_paragraph(), after=1, keep=True)
    left, right = B["eq"]
    a, b = left[0][1], left[1][1]
    run(p, "%s A student starts with %s g of %s and %s g of %s. The balanced equation is  %s." % (
        B["story"], sf(B["g"][a], 3), pretty(a), sf(B["g"][b], 3), pretty(b), B["text"]), 9.5)
    parts = q2_parts(v, B)
    for lab, text, ans, h in parts:
        part_lines(d, [(lab, nopts(text, key), ans, h * HSCALE)], key, fs=9.5)
        if lab == "b.":
            if key:
                bca_table(d, B["rx"], header="filled", filled=True, row_h=0.22, indent=0.0)
                space(d, 0.02)
            else:
                space(d, BCA_SPACE)           # students draw their own table: no template
    return d


def build_student(v):
    return build(v, key=False)


def build_key():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Free Response  •  TEACHER KEY (all versions)")
    for i, v in enumerate(U.VERSIONS):
        if i:
            d.add_section(WD_SECTION.NEW_PAGE)
        build(v, key=True, doc=d)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for v in U.VERSIONS:
        path = os.path.join(OUT, "Unit 6 - Stoichiometry - Free Response Test - VERSION %s.docx" % v)
        build_student(v).save(path); print(path)
    k = os.path.join(OUT, "Unit 6 - Stoichiometry - Free Response Test - TEACHER KEY (all versions).docx")
    build_key().save(k); print(k)
