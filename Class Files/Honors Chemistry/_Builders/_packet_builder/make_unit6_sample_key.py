"""Builds the detailed (worked-solution) answer key for the Unit 6 Stoichiometry sample test.

Every problem is worked step by step with a sentence explaining each step.  Calculations are shown as dimensional analysis in
real stacked fractions (native Word equations), so the units can be seen cancelling.  All numbers come from make_stoich_test.py
(the same values that built the test), so the key cannot drift from the test.     python3 make_unit6_sample_key.py
"""
import os, sys, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "_Builders"))
import make_stoich_test as T
T.shade_cell = lambda *a, **k: None            # no grey shading
T.shade = lambda *a, **k: None
import keykit as K
from docx.shared import Pt, Inches
from make_stoich import sf, mm_exact, VM
import paths as _paths

OUT = _paths.out(6, "Sample Tests")


def m2(f):
    return "%.2f" % mm_exact(f)


def F(f):
    return T.pretty(f)


# ---------------------------------------------------------------- tiny writing helpers
def head(d, text, size=13, before=10):
    K.heading(d, text, size, before)


def qhead(d, n, letter, text):
    p = K.para(d, before=8, after=1, keep=True)
    K.run(p, "%d.  Answer: %s" % (n, letter), 11, bold=True)
    K.run(p, "   (" + text + ")", 10)


def stem(d, text):
    K.para(d, text, 9, after=2, left=0.3, color="555555", italic=True, keep=True)


def say(d, text, keep=False, after=2):
    K.para(d, text, 10, after=after, left=0.3, keep=keep)


def step(d, k, text):
    p = K.para(d, before=2, after=1, left=0.55, hang=0.25, keep=True)
    K.run(p, "%d.\t" % k, 10, bold=True)
    K.rich(p, text, 10)


def eq(d, markup, keep=True):
    K.math_line(d, markup, left=0.6, after=2, keep=keep)


def common(d, text):
    K.para(d, "**Common mistakes:** " + text, 9, after=2, left=0.3, color="444444")


def fr_(n, dn):
    return "{%s|%s}" % (n, dn)


def strip_pts(t):
    return re.sub(r"\s*\((?:\d+ pts?)\)\.?", "", t).replace("  ", " ")


# ---------------------------------------------------------------- Part I
def part1(d):
    head(d, "Part I: Multiple Choice", 13, before=6)
    ch = lambda i: T.choices(i)[T.POS[i]]
    L = lambda i: "ABCD"[T.POS[i]]
    MCs = T.MC

    # 1 -------------------------------------------------------------
    qhead(d, 1, L(0), ch(0)); stem(d, MCs[0][0])
    step(d, 1, "Read the coefficients as **moles**, not grams. In 4Al + 3O₂ → 2Al₂O₃ the 4, 3 and 2 are the number of moles of each substance in one run of the reaction.")
    step(d, 2, "So 4 mol of Al react with 3 mol of O₂ to make 2 mol of Al₂O₃. These are the mole ratios you use in every stoichiometry problem.")
    common(d, "Treating the coefficients as grams. Coefficients count particles (moles), and one mole of different substances has different masses.")

    # 2 -------------------------------------------------------------
    qhead(d, 2, L(1), ch(1)); stem(d, MCs[1][0])
    step(d, 1, "The problem starts in moles and ends in moles, so only the **mole ratio** is needed. The ratio comes from the coefficients: 3 mol H₂ is equivalent to 2 mol NH₃.")
    step(d, 2, "Set up the fraction so the moles of H₂ are on the bottom and cancel.")
    eq(d, "4.5 mol H₂ × %s = **%s mol NH₃**" % (fr_("2 mol NH₃", "3 mol H₂"), sf(T.q2, 2)))
    say(d, "The units mol H₂ cancel and leave mol NH₃.")
    common(d, "Flipping the ratio (4.5 × 3/2 = 6.8 mol) or not using a ratio at all (4.5 mol). Ask yourself whether 4.5 mol of H₂ could make more NH₃ than the ratio allows: 3 H₂ make only 2 NH₃, so the answer must be smaller than 4.5.")

    # 3 -------------------------------------------------------------
    qhead(d, 3, L(2), ch(2)); stem(d, MCs[2][0])
    step(d, 1, "The problem starts in grams and ends in grams, so it takes three conversions: grams Fe → moles Fe (molar mass), moles Fe → moles Fe₂O₃ (mole ratio), moles Fe₂O₃ → grams Fe₂O₃ (molar mass).")
    step(d, 2, "Molar masses: Fe = 55.85 g/mol; Fe₂O₃ = 2(55.85) + 3(16.00) = 159.70 g/mol. Each conversion factor is arranged so the unit you want to remove is on the bottom.")
    eq(d, "11.17 g Fe × %s × %s × %s = **%s g Fe₂O₃**" % (fr_("1 mol Fe", "55.85 g Fe"), fr_("2 mol Fe₂O₃", "4 mol Fe"), fr_("159.70 g Fe₂O₃", "1 mol Fe₂O₃"), sf(T.q3, 3)))
    step(d, 3, "Check: Fe₂O₃ is heavier than Fe because it also contains oxygen, so the answer (16.0 g) should be larger than 11.17 g. It is.")
    common(d, "Leaving out the mole ratio (giving %s g) or using 4/2 instead of 2/4." % sf(T.n_fe * mm_exact("Fe2O3"), 3))

    # 4 -------------------------------------------------------------
    qhead(d, 4, L(3), ch(3)); stem(d, MCs[3][0])
    step(d, 1, "Start with moles of KClO₃, use the mole ratio to get moles of O₂, then convert moles of gas to liters with 22.4 L/mol (STP).")
    eq(d, "0.200 mol KClO₃ × %s × %s = **%s L O₂**" % (fr_("3 mol O₂", "2 mol KClO₃"), fr_("22.4 L O₂", "1 mol O₂"), sf(T.q4, 3)))
    say(d, "Middle value: 0.200 mol × 3/2 = 0.300 mol O₂. Then 0.300 mol × 22.4 L/mol = 6.72 L.")
    common(d, "Skipping the mole ratio (4.48 L) or flipping it (2.99 L).")

    # 5 -------------------------------------------------------------
    qhead(d, 5, L(4), ch(4)); stem(d, MCs[4][0])
    step(d, 1, "The student's setup is: g C₃H₈ → mol C₃H₈ → g CO₂. Look at the units: the first fraction turns grams of C₃H₈ into moles of C₃H₈, but the second fraction needs moles of **CO₂** on the bottom.")
    step(d, 2, "A conversion between two different substances needs a mole ratio from the balanced equation. It belongs between the two molar masses:")
    eq(d, "g C₃H₈ × %s × %s × %s" % (fr_("1 mol C₃H₈", "44.11 g C₃H₈"), fr_("**3 mol CO₂**", "**1 mol C₃H₈**"), fr_("44.01 g CO₂", "1 mol CO₂")))
    say(d, "The bolded fraction is the missing step. Without it the mol C₃H₈ never cancel with anything.")
    common(d, "Choosing 22.4 L/mol: the question asks for grams, not liters, so no gas volume is needed.")

    # 6 -------------------------------------------------------------
    qhead(d, 6, L(5), ch(5)); stem(d, MCs[5][0])
    step(d, 1, "To compare reactants fairly, divide each reactant's moles by its coefficient. This is the mol rxn: the number of times the balanced equation can run using that reactant.")
    eq(d, "mol rxn = %s" % fr_("starting moles of the reactant", "its coefficient"))
    step(d, 2, "The reactant with the **smallest** mol rxn runs out first, so it is the limiting reactant.")
    common(d, "Thinking mol rxn is leftover moles, grams divided by the coefficient, or moles of product.")

    # 7 -------------------------------------------------------------
    qhead(d, 7, L(6), ch(6)); stem(d, MCs[6][0])
    step(d, 1, "Both amounts are already in moles, so divide each by its coefficient from CH₄ + 2O₂ → CO₂ + 2H₂O.")
    eq(d, "CH₄:  %s = 1.5          O₂:  %s = %s" % (fr_("1.5 mol", "1"), fr_("2.5 mol", "2"), sf(2.5 / 2, 3)))
    step(d, 2, "O₂ has the smaller mol rxn (1.25 < 1.5), so **O₂ is limiting**. CH₄ is in excess.")
    say(d, "Notice that 2.5 mol is more than 1.5 mol, but the equation needs 2 mol O₂ for every 1 mol CH₄. Raw moles do not decide the limiting reactant; moles divided by the coefficient does.")

    # 8 -------------------------------------------------------------
    qhead(d, 8, L(7), ch(7)); stem(d, MCs[7][0])
    step(d, 1, "The reactants are given in grams, so convert each to moles first.")
    eq(d, "10.0 g Na × %s = %s mol Na" % (fr_("1 mol Na", "22.99 g Na"), sf(T.r8.get("Na")["before"], 3)))
    eq(d, "10.0 g Cl₂ × %s = %s mol Cl₂" % (fr_("1 mol Cl₂", "70.90 g Cl₂"), sf(T.r8.get("Cl2")["before"], 3)))
    step(d, 2, "Divide each by its coefficient in 2Na + Cl₂ → 2NaCl.")
    eq(d, "Na:  %s = %s          Cl₂:  %s = %s" % (fr_("%s mol" % sf(T.r8.get("Na")["before"], 3), "2"), sf(T.r8.get("Na")["rxn"], 3),
                                                  fr_("%s mol" % sf(T.r8.get("Cl2")["before"], 3), "1"), sf(T.r8.get("Cl2")["rxn"], 3)))
    step(d, 3, "Cl₂ has the smaller mol rxn, so **Cl₂ is limiting**. The two masses are equal, but a mole of Cl₂ weighs much more than a mole of Na, so 10.0 g of Cl₂ is far fewer moles. Equal masses do not mean equal moles.")

    # 9 -------------------------------------------------------------
    qhead(d, 9, L(8), ch(8)); stem(d, MCs[8][0])
    step(d, 1, "Count the particles in the box: 4 N₂ and 9 H₂. Particles are proportional to moles, so you can use the counts the same way you use moles.")
    step(d, 2, "Divide each count by its coefficient in N₂ + 3H₂ → 2NH₃.")
    eq(d, "N₂:  %s = 4          H₂:  %s = 3" % (fr_("4", "1"), fr_("9", "3")))
    step(d, 3, "H₂ has the smaller value, so **H₂ is limiting**, even though there are more H₂ particles than N₂ particles. Four N₂ would need 12 H₂, and only 9 are there.")

    # 10 ------------------------------------------------------------
    qhead(d, 10, L(9), ch(9)); stem(d, MCs[9][0])
    step(d, 1, "Find the limiting reactant with mol rxn in 2Al + 3Cl₂ → 2AlCl₃.")
    eq(d, "Al:  %s = 0.30          Cl₂:  %s = 0.25" % (fr_("0.60 mol", "2"), fr_("0.75 mol", "3")))
    step(d, 2, "Cl₂ is smaller, so it limits. The reaction runs 0.25 times. The Change row is the coefficient × 0.25 for every substance, so Al used up is:")
    eq(d, "Al used = 2 × 0.25 = 0.50 mol")
    step(d, 3, "The After row for the excess reactant is starting moles minus moles used.")
    eq(d, "Al left = 0.60 mol − 0.50 mol = **0.10 mol Al**")

    # 11 ------------------------------------------------------------
    qhead(d, 11, L(10), ch(10)); stem(d, MCs[10][0])
    step(d, 1, "The limiting reactant (Cl₂) sets how much product forms. The reaction ran 0.25 times, and the coefficient of AlCl₃ is 2.")
    eq(d, "AlCl₃ = 2 × 0.25 = **0.50 mol**")
    say(d, "The same answer comes from the limiting reactant with a mole ratio: 0.75 mol Cl₂ × 2 mol AlCl₃ / 3 mol Cl₂ = 0.50 mol.")
    common(d, "Using the excess reactant (Al) to find the product. The product amount is always set by the limiting reactant.")

    # 12 ------------------------------------------------------------
    qhead(d, 12, L(11), ch(11)); stem(d, MCs[11][0])
    step(d, 1, "From question 8, Cl₂ is limiting, so start from Cl₂ and use mol → mol → grams.")
    eq(d, "10.0 g Cl₂ × %s × %s × %s = **%s g NaCl**" % (fr_("1 mol Cl₂", "70.90 g Cl₂"), fr_("2 mol NaCl", "1 mol Cl₂"), fr_("58.44 g NaCl", "1 mol NaCl"), sf(T.q12, 3)))
    say(d, "Check with the BCA After row: %s mol NaCl × 58.44 g/mol = %s g." % (sf(T.r8.get("NaCl")["after"], 3), sf(T.q12, 3)))
    common(d, "Starting from Na (the wrong limiting reactant), which would give %s g, or answering 20.0 g by adding the two starting masses." % sf(T.r8.get("Na")["before"] * mm_exact("NaCl"), 3))

    # 13 ------------------------------------------------------------
    qhead(d, 13, L(12), ch(12)); stem(d, MCs[12][0])
    step(d, 1, "The excess reactant is Na. First find how much Na the limiting Cl₂ uses up.")
    eq(d, "10.0 g Cl₂ × %s × %s = %s mol Na used" % (fr_("1 mol Cl₂", "70.90 g Cl₂"), fr_("2 mol Na", "1 mol Cl₂"), sf(2 * T.r8.get("Cl2")["rxn"], 3)))
    step(d, 2, "Subtract from the Na you started with (0.435 mol, from question 8).")
    eq(d, "%s mol − %s mol = %s mol Na left" % (sf(T.r8.get("Na")["before"], 3), sf(2 * T.r8.get("Cl2")["rxn"], 3), sf(T.r8.get("Na")["after"], 3)))
    step(d, 3, "The question asks for a mass, so convert the moles left to grams.")
    eq(d, "%s mol Na × %s = **%s g Na**" % (sf(T.r8.get("Na")["after"], 3), fr_("22.99 g Na", "1 mol Na"), sf(T.q13, 3)))
    common(d, "Subtracting the mass of Cl₂ used from the 10.0 g of Na (the two are different substances, so their masses cannot be subtracted), or reporting the moles of Na left as if they were grams.")

    # 14 ------------------------------------------------------------
    qhead(d, 14, L(13), ch(13)); stem(d, MCs[13][0])
    step(d, 1, "Left of point P, adding more A makes more product, because B is in excess and A is the limiting reactant.")
    step(d, 2, "At P, A and B are used up together in the exact ratio in the equation.")
    step(d, 3, "Right of P, there is more A than B can react with. B is now the limiting reactant, so the product stops increasing. The flat line means extra A is in excess and cannot make more product.")

    # 15 ------------------------------------------------------------
    qhead(d, 15, L(14), ch(14)); stem(d, MCs[14][0])
    step(d, 1, "Percent yield compares what you actually collected to the theoretical yield.")
    eq(d, "percent yield = %s × 100" % fr_("actual yield", "theoretical yield"))
    eq(d, "%s × 100 = **%s%%**" % (fr_("9.30 g", "12.4 g"), sf(T.q15, 3)))
    common(d, "Putting the theoretical yield on top (%s%%, which is over 100%%), or subtracting (%s)." % (sf(100 * 12.4 / 9.30, 3), sf(12.4 - 9.30, 3)))

    # 16 ------------------------------------------------------------
    qhead(d, 16, L(15), ch(15)); stem(d, MCs[15][0])
    step(d, 1, "Solve the percent yield equation for the actual yield. Change 82.0% to the decimal 0.820 first.")
    eq(d, "actual yield = %s × 6.50 g = **%s g**" % (fr_("82.0", "100"), sf(T.q16, 3)))
    say(d, "It makes sense that the actual yield is less than the theoretical yield (6.50 g), since the yield is under 100%.")

    # 17 ------------------------------------------------------------
    qhead(d, 17, L(16), ch(16)); stem(d, MCs[16][0])
    step(d, 1, "A percent yield over 100% means the actual yield is bigger than the theoretical yield, which is the maximum possible. The measured mass must be too large.")
    step(d, 2, "A product that is still wet or has impurities weighs more than it should, so it gives a percent yield that is too high. The other choices all lower the mass of product, which would give a yield under 100%.")

    # 18 ------------------------------------------------------------
    qhead(d, 18, L(17), ch(17)); stem(d, MCs[17][0])
    step(d, 1, "Ask of each choice: does the error make the collected mass smaller (lower yield) or larger (higher yield)?")
    step(d, 2, "Leaving solid behind in the beaker means less of the precipitate reaches the filter, so the actual yield goes **down**. The other three add mass (wet product, filter paper not subtracted) or do not change the amount of product (more excess reactant).")

    # 19 ------------------------------------------------------------
    qhead(d, 19, L(18), ch(18)); stem(d, MCs[18][0])
    step(d, 1, "Magnesium has 12 electrons: 1s²2s²2p⁶3s². In forming MgO, magnesium loses its **two 3s electrons** (the outermost ones) to oxygen.")
    step(d, 2, "That leaves 10 electrons, giving the ion Mg²⁺ the neon configuration: **1s²2s²2p⁶**.")
    common(d, "Keeping the 3s electrons (that is the neutral atom) or adding electrons to the 2p subshell (that is an oxygen-like configuration).")

    # 20 ------------------------------------------------------------
    qhead(d, 20, L(19), ch(19)); stem(d, MCs[19][0])
    step(d, 1, "Find the theoretical yield of H₂ gas from the Mg, using grams → moles → moles → liters.")
    eq(d, "4.86 g Mg × %s × %s × %s = %s L H₂" % (fr_("1 mol Mg", "24.31 g Mg"), fr_("1 mol H₂", "1 mol Mg"), fr_("22.4 L H₂", "1 mol H₂"), sf(T.theo20, 3)))
    step(d, 2, "Compare the 4.00 L actually collected with the theoretical volume.")
    eq(d, "%s × 100 = **%s%%**" % (fr_("4.00 L", "%s L" % sf(T.theo20, 3)), sf(T.q20, 3)))
    common(d, "Inverting the fraction (which would give over 100%).")


# ---------------------------------------------------------------- Part II
def bca_explain(d, rx):
    say(d, "**BCA table.** Before = starting moles. mol rxn = Before ÷ coefficient for each reactant (the smallest one is the limiting reactant). "
           "Change = coefficient × the smallest mol rxn, with a minus sign for reactants and a plus sign for products. After = Before + Change.", after=3)
    T.bca_table(d, rx, header="filled", filled=True, row_h=0.26, indent=0.3)
    K.para(d, "", 4, after=2)


def part2(d):
    head(d, "Part II: Free Response", 13, before=12)

    # ---- FR 1
    K.para(d, strip_pts(T.FR1_TITLE), 10.5, before=6, after=3, bold=True, keep=True)
    rx = T.rx1
    p = {lab: (txt) for lab, txt, ans, h in T.fr1_parts()}
    K.para(d, "a.  " + strip_pts(p["a."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Use the molar mass of each reactant to convert grams to moles: Fe₂O₃ = 2(55.85) + 3(16.00) = 159.70 g/mol; CO = 12.01 + 16.00 = 28.01 g/mol.")
    eq(d, "20.0 g Fe₂O₃ × %s = **%s mol Fe₂O₃**" % (fr_("1 mol Fe₂O₃", "159.70 g Fe₂O₃"), sf(rx.get("Fe2O3")["before"], 3)))
    eq(d, "15.0 g CO × %s = **%s mol CO**" % (fr_("1 mol CO", "28.01 g CO"), sf(rx.get("CO")["before"], 3)))
    K.para(d, "b.  " + strip_pts(p["b."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Fill in the Before row with the moles from part a, and 0 for the products.")
    step(d, 2, "mol rxn: divide each reactant by its coefficient in Fe₂O₃ + 3CO → 2Fe + 3CO₂.")
    eq(d, "Fe₂O₃:  %s = %s          CO:  %s = %s" % (fr_("%s mol" % sf(rx.get("Fe2O3")["before"], 3), "1"), sf(rx.get("Fe2O3")["rxn"], 3),
                                                      fr_("%s mol" % sf(rx.get("CO")["before"], 3), "3"), sf(rx.get("CO")["rxn"], 3)))
    step(d, 3, "The smaller value, %s, is the amount the reaction runs. Change = coefficient × %s for every substance (minus for reactants, plus for products). After = Before + Change." % (sf(rx.get("Fe2O3")["rxn"], 3), sf(rx.get("Fe2O3")["rxn"], 3)))
    bca_explain(d, rx)
    K.para(d, "c.  " + strip_pts(p["c."]), 10, before=4, after=1, keep=True)
    say(d, "**Fe₂O₃ is limiting.** Its mol rxn (%s) is smaller than CO's (%s), and its After value is 0 in the table, so it is completely used up." % (sf(rx.get("Fe2O3")["rxn"], 3), sf(rx.get("CO")["rxn"], 3)))
    K.para(d, "d.  " + strip_pts(p["d."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Take the moles of Fe from the After row (the limiting reactant already gave this number) and convert to grams with the molar mass of Fe.")
    eq(d, "%s mol Fe × %s = **%s g Fe**" % (sf(rx.get("Fe")["after"], 3), fr_("55.85 g Fe", "1 mol Fe"), sf(T.fe_g, 3)))
    K.para(d, "e.  " + strip_pts(p["e."]), 10, before=4, after=1, keep=True)
    step(d, 1, "The excess reactant is CO. Its After value in the table is how many moles are left over.")
    step(d, 2, "Convert those moles to grams.")
    eq(d, "%s mol CO × %s = **%s g CO**" % (sf(rx.get("CO")["after"], 3), fr_("28.01 g CO", "1 mol CO"), sf(T.co_left, 3)))
    common(d, "Reporting the starting 15.0 g, or subtracting grams of reactants from each other instead of using the table.")

    # ---- FR 2
    K.para(d, strip_pts(T.FR2_TITLE), 10.5, before=10, after=3, bold=True, keep=True)
    rx = T.rx2
    p = {lab: txt for lab, txt, ans, h in T.fr2_parts()}
    K.para(d, "a.  " + strip_pts(p["a."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Write the formulas using the charges: barium is Ba²⁺, chloride Cl⁻, sodium Na⁺, sulfate SO₄²⁻. Switching partners gives BaSO₄ and NaCl.")
    step(d, 2, "Balance: 2 Na on the right needs 2 Na on the left, so Na₂SO₄ is already right and NaCl gets a 2. Barium sulfate is the solid (it is the white precipitate); the other three are aqueous.")
    eq(d, "**BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s) + 2NaCl(aq)**")
    K.para(d, "b.  " + strip_pts(p["b."]), 10, before=4, after=1, keep=True)
    eq(d, "4.17 g BaCl₂ × %s = **%s mol BaCl₂**" % (fr_("1 mol BaCl₂", "208.23 g BaCl₂"), sf(rx.get("BaCl2")["before"], 3)))
    eq(d, "3.55 g Na₂SO₄ × %s = **%s mol Na₂SO₄**" % (fr_("1 mol Na₂SO₄", "142.04 g Na₂SO₄"), sf(rx.get("Na2SO4")["before"], 3)))
    K.para(d, "c.  " + strip_pts(p["c."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Top row: each substance with its coefficient (BaCl₂ 1, Na₂SO₄ 1, BaSO₄ 1, NaCl 2).")
    step(d, 2, "The two reactants have the same coefficient, so the one with fewer moles is limiting: BaCl₂ (%s mol vs %s mol)." % (sf(rx.get("BaCl2")["before"], 3), sf(rx.get("Na2SO4")["before"], 3)))
    bca_explain(d, rx)
    K.para(d, "d.  " + strip_pts(p["d."]), 10, before=4, after=1, keep=True)
    say(d, "**BaCl₂.** It has the smaller mol rxn (%s vs %s) and reaches 0 in the After row." % (sf(rx.get("BaCl2")["rxn"], 3), sf(rx.get("Na2SO4")["rxn"], 3)))
    K.para(d, "e.  " + strip_pts(p["e."]), 10, before=4, after=1, keep=True)
    eq(d, "%s mol BaSO₄ × %s = **%s g BaSO₄**" % (sf(rx.get("BaSO4")["after"], 3), fr_("233.39 g BaSO₄", "1 mol BaSO₄"), sf(T.theo2, 3)))
    say(d, "This is the theoretical yield: the most BaSO₄ the limiting reactant could possibly make.")
    K.para(d, "f.  " + strip_pts(p["f."]), 10, before=4, after=1, keep=True)
    say(d, "The filter paper and the solid are weighed together, so subtract the paper to get the solid alone.")
    eq(d, "4.97 g − 0.92 g = **%s g BaSO₄**" % sf(T.act2, 3))
    K.para(d, "g.  " + strip_pts(p["g."]), 10, before=4, after=1, keep=True)
    eq(d, "%s × 100 = **%s%%**" % (fr_("%s g" % sf(T.act2, 3), "%s g" % sf(T.theo2, 3)), sf(T.pct2, 3)))
    K.para(d, "h.  " + strip_pts(p["h."]), 10, before=4, after=1, keep=True)
    say(d, "The actual yield is less than the theoretical yield, so some product was lost or never formed. Any one of these earns credit: some precipitate stuck to the beaker, stir rod or filter paper; some passed through the filter; the reaction did not finish. "
           "\"Human error\" alone is too vague. Name what happened to the solid.")

    # ---- FR 3
    K.para(d, strip_pts(T.FR3_TITLE), 10.5, before=10, after=3, bold=True, keep=True)
    rx = T.rx3
    p = {lab: txt for lab, txt, ans, h in T.fr3_parts()}
    K.para(d, "a.  " + strip_pts(p["a."]), 10, before=4, after=1, keep=True)
    step(d, 1, "Convert each reactant to moles. Mg is a mass, so use its molar mass. O₂ is a gas volume at STP, so use 22.4 L/mol.")
    eq(d, "5.00 g Mg × %s = %s mol Mg" % (fr_("1 mol Mg", "24.31 g Mg"), sf(rx.get("Mg")["before"], 3)))
    eq(d, "2.80 L O₂ × %s = %s mol O₂" % (fr_("1 mol O₂", "22.4 L O₂"), sf(rx.get("O2")["before"], 3)))
    step(d, 2, "mol rxn in 2Mg + O₂ → 2MgO:")
    eq(d, "Mg:  %s = %s          O₂:  %s = %s" % (fr_("%s mol" % sf(rx.get("Mg")["before"], 3), "2"), sf(rx.get("Mg")["rxn"], 3),
                                                  fr_("%s mol" % sf(rx.get("O2")["before"], 3), "1"), sf(rx.get("O2")["rxn"], 3)))
    bca_explain(d, rx)
    K.para(d, "b.  " + strip_pts(p["b."]), 10, before=4, after=1, keep=True)
    say(d, "**Mg is limiting.** Its mol rxn (%s) is smaller than O₂'s (%s) and its After value is 0." % (sf(rx.get("Mg")["rxn"], 3), sf(rx.get("O2")["rxn"], 3)))
    K.para(d, "c.  " + strip_pts(p["c."]), 10, before=4, after=1, keep=True)
    eq(d, "%s mol MgO × %s = **%s g MgO**" % (sf(rx.get("MgO")["after"], 3), fr_("40.31 g MgO", "1 mol MgO"), sf(T.mgo_g, 3)))
    K.para(d, "d.  " + strip_pts(p["d."]), 10, before=4, after=1, keep=True)
    say(d, "The excess reactant is O₂. Take its After value from the table and convert moles of gas to liters.")
    eq(d, "%s mol O₂ × %s = **%s L O₂**" % (sf(rx.get("O2")["after"], 3), fr_("22.4 L O₂", "1 mol O₂"), sf(T.o2_left_L, 3)))
    K.para(d, "e.  " + strip_pts(p["e."]), 10, before=4, after=1, keep=True)
    say(d, "The classmate's numbers are correct: 2.80 L of O₂ is %s mol, which is %s g, and that is less than 5.00 g of Mg." % (sf(2.80 / VM, 3), sf(T.o2_mass, 3)))
    eq(d, "2.80 L O₂ × %s × %s = %s g O₂" % (fr_("1 mol O₂", "22.4 L O₂"), fr_("32.00 g O₂", "1 mol O₂"), sf(T.o2_mass, 3)))
    say(d, "The mistake is comparing **masses**. Mg needs 2 mol for each 1 mol of O₂, so the amounts must be compared as moles divided by the coefficient. "
           "Mg: %s ÷ 2 = %s; O₂: %s ÷ 1 = %s. Mg is smaller, so it runs out first." % (sf(rx.get("Mg")["before"], 3), sf(rx.get("Mg")["rxn"], 3), sf(rx.get("O2")["before"], 3), sf(rx.get("O2")["rxn"], 3)))


def build():
    d = K.new_doc("Honors Chemistry  •  Unit 6 Sample Test  •  Worked-Solution Key")
    K.para(d, "Stoichiometry Unit: Sample Test", 18, after=0, bold=True)
    K.para(d, "Worked-Solution Answer Key", 13, after=3, bold=True, color="444444")
    K.para(d, "Every problem is worked out step by step, and each step says why it is done. Calculations are written as dimensional analysis, "
              "so you can see the unit you do not want on the bottom of a fraction cancelling the same unit on top. "
              "Atomic masses are rounded to 0.01 g/mol and 1 mol of gas is 22.4 L at STP. Intermediate values are carried unrounded and the final answer is rounded to 3 significant figures.",
           9.5, after=4, color="333333")
    K.heading(d, "Answers at a glance", 11, before=4)
    K.para(d, "Part I:  " + "   ".join("%d%s" % (i + 1, "ABCD"[T.POS[i]]) for i in range(20)), 10, after=2)
    K.para(d, "Part II:  1 — %s g Fe, %s g CO left over.   2 — %s g BaSO₄ theoretical, %s%% yield.   3 — %s g MgO, %s L O₂ left over." % (
        sf(T.fe_g, 3), sf(T.co_left, 3), sf(T.theo2, 3), sf(T.pct2, 3), sf(T.mgo_g, 3), sf(T.o2_left_L, 3)), 10, after=2)
    part1(d)
    part2(d)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "Unit 6 - Stoichiometry - SAMPLE TEST WORKED SOLUTIONS.docx")
    build().save(path)
    print(path)
