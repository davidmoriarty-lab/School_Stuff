"""Builds Unit 5 (Moles) multiple-choice test VERSION B (11 questions, same topics and difficulty as the original Moles MCQs) and a teacher key.

Question-for-question match with the original: 1 molar mass of a compound named with a Roman numeral, 2 sig figs, 3 liters of gas to moles,
4 first conversion (concept), 5 particles to moles, 6 grams to moles, 7 grams of a diatomic gas to moles, 8 predict a product,
9 moles of gas to liters, 10 moles to atoms, 11 percent composition.  Every answer is computed here; every wrong choice is a named mistake.
python3 make_unit5_mc.py
"""
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from docx.enum.section import WD_SECTION
from make_unit5_test import new_doc, set_cols, run, fmt, rule, footer
from make_stoich import sf, mm_exact
import build_moles as B
import paths as _paths

OUT = _paths.out(5, "Multiple Choice")
NA, VM = 6.022e23, 22.4
SUP = str.maketrans("0123456789-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁻")
pretty = B.pretty


def sci(x, nsf=3):
    """3.01e23 -> '3.01 × 10²³'"""
    m, e = ("%.*e" % (nsf - 1, x)).split("e")
    return "%s × 10%s" % (m, str(int(e)).translate(SUP))


def uniq(right, cands):
    out = []
    for c in cands:
        if c != right and c not in out:
            out.append(c)
    assert len(out) >= 3, (right, out)
    return out[:3]


M = mm_exact
items = []

# 1 molar mass of iron(II) bromide
m1 = M("FeBr2")
items.append(dict(q="What is the molar mass of iron (II) bromide?", right="%s g/mol" % sf(m1, 5),
                  wrong=uniq("x", ["%s g/mol" % sf(M("FeBr3"), 5), "%s g/mol" % sf(M("FeBr"), 5), "%s g/mol" % sf(M("Fe2Br3"), 5)]),
                  why="Iron (II) is Fe²⁺ and bromide is Br⁻, so the formula is FeBr₂. 55.85 + 2(79.90) = %s g/mol. Choosing FeBr₃ (%s), FeBr (%s) or Fe₂Br₃ (%s) comes from using the wrong charge or ignoring the roman numeral." % (
                      sf(m1, 5), sf(M("FeBr3"), 5), sf(M("FeBr"), 5), sf(M("Fe2Br3"), 5))))

# 2 sig figs
items.append(dict(q="How many sig figs are in 0.005040?", right="4", wrong=["3", "6", "7"],
                  why="Leading zeros are not significant. The 5, the 0 between 5 and 4, the 4, and the final 0 (it comes after the decimal point and the other digits) are significant: 4."))

# 3 liters to moles
n3 = 33.6 / VM
items.append(dict(q="33.6 L of oxygen gas at STP is how many moles of oxygen?", right="%s mol" % sf(n3, 3),
                  wrong=uniq("x", ["%s mol" % sf(33.6 * VM, 3), "%s mol" % sf(22.4 / 33.6, 3), "1.00 mol"]),
                  why="At STP 1 mol of gas is 22.4 L, so 33.6 L × (1 mol / 22.4 L) = %s mol. Multiplying instead of dividing gives %s; flipping the fraction gives %s." % (sf(n3, 3), sf(33.6 * VM, 3), sf(22.4 / 33.6, 3))))

# 4 first conversion
items.append(dict(q="When changing a given volume of a gas at STP to grams, your first conversion will change liters to", right="moles",
                  wrong=["grams", "atomic mass units", "particles"],
                  why="Moles are the bridge. Liters are converted to moles with 22.4 L/mol, and then moles are converted to grams with the molar mass."))

# 5 particles to moles
n5 = 1.8066e24 / NA
assert abs(n5 - 3.000) < 1e-3
items.append(dict(q="How many moles of lithium are there in 1.8066 × 10²⁴ atoms of lithium?", right="%s mol" % sf(n5, 4),
                  wrong=["%s mol" % sf(1 / 3.0, 4), "22.4 mol", sci(1.8066e24 * NA, 4) + " mol"],
                  why="Divide the number of atoms by Avogadro's number: 1.8066 × 10²⁴ atoms × (1 mol / 6.022 × 10²³ atoms) = %s mol. The answer is a small number of moles because a mole is a huge number of atoms." % sf(n5, 4)))

# 6 grams to moles
n6 = 360. / M("C6H12O6")
items.append(dict(q="How many moles are in 360. g of C₆H₁₂O₆?", right="%s mol" % sf(n6, 3),
                  wrong=uniq("x", [sci(360. * M("C6H12O6"), 3) + " mol", "%s mol" % sf(M("C6H12O6") / 360., 3), sci(n6 * NA, 3) + " mol"]),
                  why="Molar mass of C₆H₁₂O₆ = 6(12.01) + 12(1.01) + 6(16.00) = %s g/mol. 360. g × (1 mol / %s g) = %s mol. Multiplying by the molar mass gives %s; flipping it gives %s; %s is the number of molecules, not moles." % (
                      sf(M("C6H12O6"), 5), sf(M("C6H12O6"), 5), sf(n6, 3), sf(360. * M("C6H12O6"), 3), sf(M("C6H12O6") / 360., 3), sci(n6 * NA, 3))))

# 7 grams of a diatomic gas
n7 = 35.5 / M("Cl2")
items.append(dict(q="How many moles are in 35.5 g of chlorine gas?", right="%s mol" % sf(n7, 3),
                  wrong=uniq("x", ["%s mol" % sf(35.5 / M("Cl"), 3), "%s mol" % sf(35.5 / VM, 3), sci(n7 / NA, 3) + " mol"]),
                  why="Chlorine gas is diatomic, Cl₂, with molar mass 2(35.45) = %s g/mol. 35.5 g × (1 mol / %s g) = %s mol. Using 35.45 g/mol (a single Cl atom) gives %s mol, and dividing by 22.4 (liters, not grams) gives %s." % (
                      sf(M("Cl2"), 4), sf(M("Cl2"), 4), sf(n7, 3), sf(35.5 / M("Cl"), 3), sf(35.5 / VM, 3))))

# 8 product prediction
items.append(dict(q="What is the product when magnesium reacts with nitrogen, Mg + N₂?", right="Mg₃N₂", wrong=["Mg₂N₃", "MgN", "Mg₃N"],
                  why="Magnesium forms Mg²⁺ and nitrogen forms N³⁻. Balance the charges with the crisscross: 3 Mg²⁺ (+6) and 2 N³⁻ (−6) give Mg₃N₂. Mg₂N₃ has the subscripts swapped; MgN and Mg₃N do not balance the charge."))

# 9 moles to liters
v9 = 1.50 * VM
items.append(dict(q="What volume does 1.50 mol of helium gas occupy at STP?", right="%s L" % sf(v9, 3),
                  wrong=uniq("x", ["%s L" % sf(22.4 / 1.5, 3), "%s L" % sf(1.5 * M("He"), 3), "22.4 L"]),
                  why="1.50 mol × (22.4 L / 1 mol) = %s L. Dividing instead of multiplying gives %s L, using the molar mass of He gives the grams (%s), and 22.4 L is the volume of only 1 mol." % (sf(v9, 3), sf(22.4 / 1.5, 3), sf(1.5 * M("He"), 3))))

# 10 moles to atoms
a10 = 0.400 * NA
items.append(dict(q="How many aluminum atoms are in 0.400 moles of Al?", right=sci(a10, 3),
                  wrong=[sci(0.400 / NA, 3), sci(NA, 4), sci(NA / 0.400, 3)],
                  why="0.400 mol × (6.022 × 10²³ atoms / 1 mol) = %s atoms. Dividing by Avogadro's number gives a tiny number (%s); 6.022 × 10²³ is the number in one mole, not 0.400 mol; %s comes from flipping the setup." % (sci(a10, 3), sci(0.400 / NA, 3), sci(NA / 0.400, 3))))

# 11 percent composition
mm11 = M("Al2(SO4)3")
p11 = 100 * 12 * 16.00 / mm11
items.append(dict(q="What is the percent composition of oxygen in aluminum sulfate, Al₂(SO₄)₃?", right="%s%%" % sf(p11, 3),
                  wrong=uniq("x", ["%s%%" % sf(100 * 6 * 16.00 / mm11, 3), "%s%%" % sf(100 * 4 * 16.00 / mm11, 3), "%s%%" % sf(100 - p11, 3)]),
                  why="Al₂(SO₄)₃ has 2 Al, 3 S and 12 O (3 × 4). Molar mass = 2(26.98) + 3(32.06) + 12(16.00) = %s g/mol. Mass of O = 192.00 g. (192.00 / %s) × 100 = %s%%. Counting only 6 O gives %s%%, only the 4 O in one sulfate gives %s%%, and %s%% is everything except oxygen." % (
                      sf(mm11, 5), sf(mm11, 5), sf(p11, 3), sf(100 * 6 * 16.00 / mm11, 3), sf(100 * 4 * 16.00 / mm11, 3), sf(100 - p11, 3))))

assert len(items) == 11
for it in items:
    assert len({it["right"], *it["wrong"]}) == 4, it

rnd = random.Random("u5mcB")
while True:
    POS = [rnd.randrange(4) for _ in items]
    if all(POS.count(k) >= 2 for k in range(4)) and all(not (POS[i] == POS[i + 1] == POS[i + 2]) for i in range(9)):
        break
CH = []
for it, p in zip(items, POS):
    lst = list(it["wrong"]); lst.insert(p, it["right"]); CH.append(lst)
TOP = "Use your periodic table.   1 mol of gas = 22.4 L at STP.   1 mol = 6.022 × 10²³ particles."


def build_student():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 5 Moles  •  Multiple Choice  •  Version B")
    p = fmt(d.add_paragraph(), after=2); run(p, "Unit 5 – Moles: Multiple Choice", 16, bold=True); run(p, "     Version B", 11, bold=True, color="555555")
    p = fmt(d.add_paragraph(), after=2); run(p, "Name: ______________________________      Pd: ______      Date: ____________", 10.5)
    p = fmt(d.add_paragraph(), after=3)
    run(p, "Circle the best answer for each question. Use the margins for your work. Bring a calculator.", 9, color="555555")
    p = fmt(d.add_paragraph(), after=3); run(p, TOP, 8.5, color="333333"); rule(p)
    sec = d.add_section(WD_SECTION.CONTINUOUS); set_cols(sec, 2)
    for i, it in enumerate(items):
        p = fmt(d.add_paragraph(), before=6, after=1, left=0.25, hang=0.25, keep=True)
        run(p, "%d." % (i + 1), 10, bold=True); run(p, "\t" + it["q"], 10, bold=True)
        for k, c in enumerate(CH[i]):
            p = fmt(d.add_paragraph(), left=0.55, hang=0.25, keep=(k < 3))
            run(p, "%s.\t%s" % ("ABCD"[k], c), 10)
    return d


def build_key():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 5 Moles Multiple Choice  •  Version B  •  TEACHER KEY")
    p = fmt(d.add_paragraph(), after=2); run(p, "Unit 5 – Moles: Multiple Choice, Version B: TEACHER KEY", 15, bold=True)
    p = fmt(d.add_paragraph(), after=4)
    run(p, "Version B matches the original Moles MCQs question for question (same topics, same kind of distractors). Atomic masses to 0.01 g/mol, 22.4 L/mol at STP, 6.022 × 10²³ per mole. "
           "Each wrong choice is a specific mistake, listed in the explanation.", 9, color="555555")
    p = fmt(d.add_paragraph(), after=4); run(p, "Answer pattern: " + " ".join("%d%s" % (i + 1, "ABCD"[POS[i]]) for i in range(11)), 10, bold=True)
    for i, it in enumerate(items):
        p = fmt(d.add_paragraph(), before=4, after=0, left=0.3, hang=0.3, keep=True)
        run(p, "%d.  %s  " % (i + 1, "ABCD"[POS[i]]), 10, bold=True); run(p, it["right"], 10, bold=True)
        p = fmt(d.add_paragraph(), left=0.3, after=1); run(p, it["why"], 9)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    s = os.path.join(OUT, "Unit 5 - Moles - Multiple Choice Test - VERSION B.docx")
    k = os.path.join(OUT, "Unit 5 - Moles - Multiple Choice Test - VERSION B - TEACHER KEY.docx")
    build_student().save(s); build_key().save(k)
    print(s); print(k)
    for i, it in enumerate(items):
        print(i + 1, "ABCD"[POS[i]], it["right"], "|", it["wrong"])
