"""Builds the worked-solution answer key for the AP Chemistry Thermodynamics Sample Test (20 multiple choice, 3 free response).

Every number quoted is computed (and asserted) here from the data on the test.  Calculations are written as stacked fractions
(native Word equations) with the units shown.  No point values.  Run:  python3 make_sample_key.py
"""
import math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "..", "_Builders"))
import keykit as K
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle

OUT = os.path.join(HERE, "..", "..", "..", "Thermochemistry and Free Energy", "Sample Tests")
IMG = os.path.join(HERE, "img")
os.makedirs(IMG, exist_ok=True)
R_ = 8.314


def f(n, d):
    return "{%s|%s}" % (n, d)


# ------------------------------------------------------------------ numbers behind the explanations (asserted)
mol_K = 3.9 / 39.10
q2 = mol_K * 393 / 2
assert round(q2) == 20
q3 = 0.80 / 16.04 * 890
assert round(q3) == 44
q10 = 200.0 * 4.2 * 7.0
assert q10 == 5880
q11_dT = q10 / (300.0 * 4.2)
assert round(q11_dT, 1) == 4.7
q13_q = 100.0 * 4.2 * 1.0
q13 = q13_q / 0.00500 / 1000
assert q13 == 84
q17 = 24 * 0.50 / 10.0
assert round(q17, 1) == 1.2
q20 = 50 + 8400 / (200 * 4.2)
assert q20 == 60
K21 = math.exp(-870 / (R_ * 298))
assert round(K21, 3) == 0.704
x21 = ((2 * K21 + 1) - math.sqrt((2 * K21 + 1) ** 2 - 4 * K21 * K21)) / (2 * K21)
assert round(x21, 2) == 0.32 and abs(x21 / (1 - x21) ** 2 - K21) < 1e-9
dG_check = -40.4 - 298 * (-0.1385)
assert round(dG_check, 2) == 0.87
K350 = math.exp(-(-40.4 + 350 * 0.1385) * 1000 / (R_ * 350))
assert round(K350, 3) == 0.062
mm_MgO = 24.31 + 16.00
n25, n50 = 0.25 / mm_MgO, 0.50 / mm_MgO
q23 = 100.0 * 4.18 * 4.0
dH23 = -q23 / 1000 / n50
assert round(q23) == 1672 and round(dH23) == -135
dH23_t3 = -(100.0 * 4.18 * 2.0) / 1000 / n25
assert round(dH23_t3) == -135
dHf = (-467 + -286) - (-602 + 2 * 0)
assert dHf == -151
# Hess's law, Q8: reverse Y, half of X, three W
assert 9 / 2 == 3 / 2 + 3


# ------------------------------------------------------------------ the particle-level answer to 21(a)
def particles(path):
    rnd = random.Random(4)
    fig, ax = plt.subplots(figsize=(2.9, 2.7))
    ax.set_xlim(0, 10); ax.set_ylim(-1.7, 10); ax.set_aspect("equal"); ax.axis("off")
    ax.add_patch(Rectangle((0.1, 0.1), 9.8, 9.8, fill=False, ec="black", lw=1.5))
    placed = []

    def put(kind):
        for _ in range(5000):
            x, y = rnd.uniform(1, 9), rnd.uniform(1, 9)
            if all(math.hypot(x - px, y - py) > 1.7 for px, py in placed):
                placed.append((x, y))
                a = rnd.uniform(0, math.pi); ca, sa = math.cos(a), math.sin(a)
                if kind == "NO":
                    ax.add_patch(Circle((x - .35 * ca, y - .35 * sa), .5, fc="#888888", ec="black", lw=.8))
                    ax.add_patch(Circle((x + .35 * ca, y + .35 * sa), .5, fc="white", ec="black", lw=.8))
                else:
                    for s in (-1, 1):
                        ax.add_patch(Circle((x + s * .35 * ca, y + s * .35 * sa), .5, fc="white", ec="black", lw=.8))
                return
        raise RuntimeError

    for _ in range(8):
        put("NO")
    for _ in range(2):
        put("O2")
    ax.add_patch(Circle((1.0, -1.0), .4, fc="#888888", ec="black", lw=.8)); ax.text(1.6, -1.0, "= N", va="center", fontsize=8)
    ax.add_patch(Circle((3.6, -1.0), .4, fc="white", ec="black", lw=.8)); ax.text(4.2, -1.0, "= O", va="center", fontsize=8)
    fig.savefig(path, dpi=220, bbox_inches="tight", facecolor="white"); plt.close(fig)


FIG21 = os.path.join(IMG, "thermo_sample_q21a.png")
particles(FIG21)

# ------------------------------------------------------------------ writing helpers (no shading)
def head(d, t, size=13, before=10):
    K.heading(d, t, size, before)


def qhead(d, n, letter, stem):
    p = K.para(d, before=8, after=1, keep=True)
    K.run(p, "%d.  Answer: %s" % (n, letter), 11, bold=True)
    K.para(d, stem, 9, after=2, left=0.3, color="555555", italic=True, keep=True)


def say(d, t, after=2, keep=False):
    K.para(d, t, 10, after=after, left=0.3, keep=keep)


def eq(d, m, keep=False):
    K.math_line(d, m, left=0.5, after=2, keep=keep)


def wrong(d, dct):
    p = K.para(d, before=2, after=3, left=0.3, keep=False)
    K.run(p, "Why the others are wrong.  ", 9, bold=True, color="444444")
    first = True
    for k, v in dct.items():
        if not first:
            K.run(p, "   ", 9)
        K.run(p, k + ": ", 9, bold=True, color="444444")
        K.rich(p, v, 9, color="444444")
        first = False


def item(d, n, letter, stem, body, wrongs):
    qhead(d, n, letter, stem)
    for b in body:
        if isinstance(b, tuple):
            eq(d, b[1])
        else:
            say(d, b)
    wrong(d, wrongs)


# ------------------------------------------------------------------ Part I
def part1(d):
    head(d, "Part I: Multiple Choice", 13, before=6)
    item(d, 1, "D", "Why is a spark needed for H₂ and O₂ to react at 25 °C, even though the reaction releases heat?", [
        "**Claim:** the reaction has a large activation energy.",
        "**Reasoning:** The reaction releases heat, so it is exothermic and, because it also makes a stable product, it is thermodynamically favorable. A favorable reaction can still be extremely slow if the colliding molecules do not have enough energy to break the strong H–H and O=O bonds. At 25 °C almost none of the collisions reach that energy, so no reaction is seen. The spark supplies the activation energy to start a few reactions, and the heat they release then keeps the rest going.",
    ], {"A": "the reaction is favorable (it releases heat and ΔG° is negative). 'Thermodynamically favorable' says nothing about speed.",
        "B": "the reaction is exothermic, so ΔH° is large and **negative**.",
        "C": "ΔS° is negative here (3 mol of gas become 2 mol), but that makes the reaction less favorable. It does not explain why a spark is needed."})

    item(d, 2, "C", "3.9 g of K reacts in 2K + 2H₂O → 2KOH + H₂, ΔH° = –393 kJ/mol rxn. What is true?", [
        "**Setup:** ΔH is given for the equation as written, which uses 2 mol of K. Convert 3.9 g of K to moles, then use 2 mol K = –393 kJ.",
        ("m", "3.9 g K × %s × %s = **–%.1f kJ**" % (f("1 mol K", "39.10 g K"), f("–393 kJ", "2 mol K"), q2)),
        "The sign is negative, so about 20 kJ of energy is **released**.",
    ], {"A": "right size, wrong direction. A negative ΔH means energy is released, not absorbed.",
        "B": "wrong direction and the wrong amount.",
        "D": "wrong amount. 10 kJ would come from dividing by 4 mol K instead of 2 mol K."})

    item(d, 3, "A", "Energy change when 0.80 g of CH₄ burns completely? CH₄ + 2O₂ → CO₂ + 2H₂O, ΔH = –890 kJ/mol", [
        "**Setup:** the ΔH is per mole of CH₄, so convert 0.80 g of CH₄ to moles (molar mass 16.04 g/mol) and multiply by –890 kJ per mole.",
        ("m", "0.80 g CH₄ × %s × %s = **–44 kJ**" % (f("1 mol CH₄", "16.04 g CH₄"), f("–890 kJ", "1 mol CH₄"))),
        "A small sample of methane gives a small amount of energy, and burning releases energy, so the sign is negative.",
    ], {"B": "712 kJ is 0.80 × 890: it treats 0.80 as moles instead of grams, and it has the wrong sign.",
        "C": "–712 kJ is 0.80 × (–890): it treats 0.80 as moles.",
        "D": "890 kJ is the energy for a full mole, and burning is exothermic so the sign should be negative."})

    item(d, 4, "D", "Which process produces the greatest change in entropy?", [
        "Entropy measures the number of ways energy and particles can be arranged. It increases the most when a process makes much more freedom of motion, and the biggest jump is from a condensed phase to a gas.",
        "H₂O(l) → H₂O(g) frees the molecules from their neighbors, so their positions become spread over a huge volume. That is a much larger change than the others.",
    ], {"A": "graphite to diamond is solid to solid with little change in freedom (diamond is a bit more ordered).",
        "B": "dissolving a liquid in water is liquid to solution, with a modest increase in disorder.",
        "C": "melting a solid gives an increase, but a solid-to-liquid change is far smaller than liquid-to-gas."})

    item(d, 5, "D", "Which data must be collected to calculate ΔH rxn for the reaction of HCl and NaOH in an insulated container?", [
        "q = mcΔT gives the heat. The mass comes from the **volume** of solution (density about 1 g/mL), and ΔT comes from the **initial and final temperatures**.",
        "Then ΔH rxn is in kJ per mole, so the number of moles that reacted is needed, and it comes from **concentration × volume**.",
        ("m", "ΔH_{rxn} = {q|n} = {mcΔT|M × V}"),
    ], {"A": "pressure is not needed (it is constant, and the experiment is not about a gas) and it leaves out concentration.",
        "B": "conductivity and pH do not give the heat or the moles that reacted.",
        "C": "absorbance is used in spectroscopy and is not needed. It also leaves out the volume (mass)."})

    item(d, 6, "A", "How does the temperature change in the HCl + NaOH reaction, and why?", [
        "The reaction is exothermic. The bonds in the products are lower in potential energy than the bonds in the reactants, and the difference is released as thermal energy into the solution. The molecules in the solution move faster, so the temperature **increases**.",
    ], {"B": "friction from stirring is negligible, and it is not the cause of an exothermic reaction.",
        "C": "the temperature goes up, not down. The specific heat of water affects how big the change is, not whether it happens.",
        "D": "the temperature goes up, not down. A decrease in entropy of the system is accounted for by the heat released to the surroundings."})

    item(d, 7, "A", "Given 2Al + 3/2 O₂ → Al₂O₃, ΔH = –1680 kJ, find ΔH for 1/2 Al₂O₃ → Al + 3/4 O₂.", [
        "**Compare the two equations.** The target has Al₂O₃ on the reactant side (the given equation has it as a product) so it must be reversed, which changes the sign of ΔH. Then every coefficient is cut in half (2Al → Al, 3/2 O₂ → 3/4 O₂, Al₂O₃ → 1/2 Al₂O₃), so ΔH is also cut in half.",
        ("m", "ΔH = {1|2} × (+1680 kJ) = **+840 kJ**"),
    ], {"B": "3360 kJ would be 2 × 1680: the coefficients were doubled rather than halved.",
        "C": "–840 kJ has the correct size but forgets to change the sign when the equation is reversed.",
        "D": "–1680 kJ uses the original value unchanged."})

    item(d, 8, "D", "Find ΔH for Al₂(CO₃)₃(s) → Al₂O₃(s) + 3CO₂(g) from C + O₂ → CO₂ (W), 4Al + 3O₂ → 2Al₂O₃ (X), 2Al + 9/2 O₂ + 3C → Al₂(CO₃)₃ (Y).", [
        "**Hess's law:** change each given equation until it adds up to the target, and do the same to ΔH.",
        "(1) Al₂(CO₃)₃ is a reactant in the target, but a product in equation Y. **Reverse Y:** Al₂(CO₃)₃ → 2Al + 9/2 O₂ + 3C, ΔH = –Y.",
        "(2) Al₂O₃ is a product in the target (1 mol), but equation X makes 2 mol. **Multiply X by 1/2:** 2Al + 3/2 O₂ → Al₂O₃, ΔH = 1/2 X.",
        "(3) The target has 3 CO₂ as products. **Multiply W by 3:** 3C + 3O₂ → 3CO₂, ΔH = 3W.",
        "(4) Add them. 2Al, 9/2 O₂ and 3C cancel with what the other steps use. The leftover reaction is the target.",
        ("m", "ΔH = –Y + {1|2}X + 3W = **3W + {1|2}X – Y**"),
        "Check the oxygen: 9/2 O₂ appear on the product side of the reversed Y, and 3/2 + 3 = 9/2 O₂ are used by the other two steps.",
    ], {"A": "W + X – Y uses W once (needs 3) and X once (needs 1/2).",
        "B": "3W + X – Y does not halve X.",
        "C": "3W + 1/2X + Y does not reverse Y (the sign of Y is wrong)."})

    item(d, 9, "A", "Net ionic equation for HCN (weak acid) + NaOH?", [
        "HCN is a **weak acid**, so it is mostly un-ionized in water and is written as HCN. NaOH is a strong base, so it is written as Na⁺ and OH⁻. Na⁺ does not change (spectator). The OH⁻ takes the H⁺ from HCN:",
        ("m", "**HCN + OH⁻ → CN⁻ + H₂O**"),
    ], {"B": "this is the molecular (formula) equation, not the net ionic one.",
        "C": "H⁺ + OH⁻ is the net ionic equation for a *strong* acid and a strong base. HCN does not give free H⁺.",
        "D": "this is a complete ionic equation that splits HCN into H⁺ and CN⁻ as if it were a strong acid. HCN is weak and should stay together, and a net ionic equation should not show spectator ions (CN⁻ and Na⁺ appear on both sides here)."})

    item(d, 10, "C", "HCN + NaOH in a calorimeter: 100.0 mL + 100.0 mL, the temperature rises from 21.5 °C to 28.5 °C. c = 4.2 J/g·°C. Approximate heat change?", [
        "**Step 1: mass.** The solution is 100.0 mL + 100.0 mL = 200.0 mL, and with the density of water, the mass is 200.0 g.",
        "**Step 2: ΔT** = 28.5 °C – 21.5 °C = 7.0 °C.",
        ("m", "q = mcΔT = 200.0 g × {4.2 J|g·°C} × 7.0 °C = 5880 J × {1 kJ|1000 J} = **5.9 kJ**"),
    ], {"A": "1.5 kJ is too small. It would come from using a quarter of the correct mass.",
        "B": "2.9 kJ comes from using 100.0 g. Both solutions are in the calorimeter, so the mass is 200.0 g.",
        "D": "11.8 kJ comes from using 400 g, which counts the volumes twice."})

    item(d, 11, "C", "Repeat with 200.0 mL of 1.0 M HCN and 100. mL of 0.50 M NaOH. What happens to ΔT and ΔH?", [
        "**Find the limiting reactant.** NaOH: 0.100 L × 0.50 mol/L = 0.050 mol. HCN: even in the first trial there is 0.100 L × 1.0 mol/L = 0.10 mol, which is more than the 0.050 mol of NaOH. NaOH is limiting both times, and the 0.050 mol is the same, so the same amount of reaction happens.",
        "**ΔH** is the heat per mole of reaction, so it **stays the same**. The total heat released (5.9 kJ) is also the same.",
        "**ΔT** depends on how much solution absorbs that heat. The mass is now 300 g instead of 200 g:",
        ("m", "ΔT = {q|mc} = {5880 J|300 g × 4.2 J/g·°C} = %.1f °C (it was 7.0 °C)" % q11_dT),
        "The same heat spread over more solution gives a smaller temperature rise, so ΔT **decreases**.",
    ], {"A": "more HCN does not add more reaction, because NaOH is limiting.",
        "B": "ΔH stays the same, but ΔT does not, because the mass of the solution changed.",
        "D": "ΔH cannot increase, because it is per mole and the same moles react. ΔT also changes, because the mass of the solution changed."})

    item(d, 12, "C", "K > 1 below 500 K and K < 1 above 500 K. What are the signs of ΔH° and ΔS°?", [
        "K > 1 means ΔG° is negative, and K < 1 means ΔG° is positive. So the reaction is favorable at low temperatures and unfavorable at high temperatures.",
        ("m", "ΔG° = ΔH° – TΔS°"),
        "At low T the TΔS° term is small, so the sign of ΔG° there is the sign of ΔH°. ΔG° is negative at low T, so **ΔH° < 0**.",
        "As T rises, ΔG° becomes positive. The only way to add a positive amount as T increases is –TΔS° > 0, which means **ΔS° < 0**.",
    ], {"A": "ΔH° > 0 and ΔS° > 0 gives the opposite pattern: unfavorable at low T, favorable at high T.",
        "B": "ΔH° > 0 and ΔS° < 0 is never favorable at any temperature.",
        "D": "ΔH° < 0 and ΔS° > 0 is favorable at all temperatures, so K would never drop below 1."})

    item(d, 13, "A", "AgNO₃ (50.0 mL, 0.100 M) + NaCl (50.0 mL, 0.100 M), 20.0 °C to 21.0 °C. Find the enthalpy change of the precipitation.", [
        "**Step 1: heat absorbed by the solution.**",
        ("m", "q = mcΔT = 100. g × {4.2 J|g·°C} × 1.0 °C = 420 J"),
        "**Step 2: moles of AgCl formed.** Equal moles are mixed, 1:1, so neither is in excess.",
        ("m", "0.0500 L × {0.100 mol|1 L} = 0.00500 mol AgCl"),
        "**Step 3: ΔH per mole.** The temperature went up, so the reaction **released** heat (ΔH is negative). The heat released by the reaction equals the heat gained by the solution:",
        ("m", "ΔH = –{420 J|0.00500 mol} × {1 kJ|1000 J} = **–84 kJ/mol**"),
    ], {"B": "–0.42 kJ/mol is the heat in kJ without dividing by the 0.00500 mol.",
        "C": "0.42 kJ/mol has no mole division and the wrong sign.",
        "D": "84 kJ/mol has the correct size but the wrong sign. Warming means exothermic."})

    item(d, 14, "C", "ΔG° > 0 for the forward reaction. All of these are true EXCEPT:", [
        "ΔG° = –RT ln K. If ΔG° is positive, ln K is negative, so **K < 1**, not greater than 1. Statement C is the false one.",
        "The others are true: the reverse reaction has the opposite sign of ΔG° (A), the forward reaction is not thermodynamically favorable (B) and the reverse reaction is favorable (D).",
    ], {"A": "true. Reversing a reaction changes the sign of ΔG°.", "B": "true. A positive ΔG° means not favorable.", "D": "true. The reverse has a negative ΔG°."})

    item(d, 15, "D", "Which process has the highest rate?", [
        "ΔG tells whether a process is thermodynamically favorable and how far it goes toward equilibrium. It says nothing about how **fast** it gets there. Speed depends on the activation energy, which is not given. A very negative ΔG can still be extremely slow (see question 1).",
    ], {"A": "–30 kJ is favorable, but that does not mean fast.",
        "B": "–300 kJ is more favorable, but that does not mean fast.",
        "C": "+30 kJ is not favorable, and still says nothing about the rate."})

    item(d, 16, "C", "Which element(s) are oxidized and reduced in 2H₂O₂ → 2H₂O + O₂?", [
        "Assign oxidation numbers. H is +1 in H₂O₂ and +1 in H₂O, so it does not change. Oxygen in H₂O₂ is –1 (a peroxide), in H₂O it is –2, and in O₂ it is 0.",
        ("m", "O in H₂O₂ (–1) → O in H₂O (–2): reduced.          O in H₂O₂ (–1) → O in O₂ (0): oxidized."),
        "Oxygen is both oxidized and reduced (a disproportionation).",
    ], {"A": "hydrogen is +1 on both sides, so it is not oxidized.",
        "B": "hydrogen is not reduced, and only part of the oxygen is oxidized.",
        "D": "the oxidation number of oxygen changes, so it is a redox reaction."})

    item(d, 17, "A", "O₂ from decomposing 1.0 L of H₂O₂ is collected in an evacuated 10.0 L flask at 300 K. Pressure after 400. s? (1.0 mol of gas in 1.0 L = 24 atm at 300 K)", [
        "**Step 1: H₂O₂ used up.** [H₂O₂] fell from 2.7 M to 1.7 M, so 1.0 M of H₂O₂ was used. In 1.0 L, that is 1.0 mol.",
        "**Step 2: moles of O₂.** From the equation 2H₂O₂ → 2H₂O + O₂:",
        ("m", "1.0 mol H₂O₂ × {1 mol O₂|2 mol H₂O₂} = 0.50 mol O₂"),
        "**Step 3: pressure.** The O₂ now fills 10.0 L. At the same temperature, the concentration of O₂ is 0.50 mol / 10.0 L = 0.050 mol/L, and 1.0 mol/L gives 24 atm:",
        ("m", "P = 0.050 {mol|L} × {24 atm|1.0 mol/L} = **1.2 atm**"),
    ], {"B": "2.4 atm uses 1.0 mol of O₂ in the 10.0 L flask, forgetting the 2:1 ratio.",
        "C": "12 atm uses 0.50 mol of O₂ but forgets that the gas expands into 10.0 L.",
        "D": "24 atm is the pressure of 1.0 mol in 1.0 L, so it uses neither the ratio nor the volume of the flask."})

    item(d, 18, "B", "How can the order of the reaction be determined from the data?", [
        "The order has to come from the data, not from the equation. For a first-order reaction, the integrated rate law is ln[A] = –kt + ln[A]₀, so a plot of **ln[H₂O₂] versus time is a straight line**.",
        ("m", "ln[A] = –kt + ln[A]₀          (y = mx + b)"),
        "A second-order reaction gives a straight line for 1/[A] versus time, and a zero-order reaction gives a line for [A] versus time.",
    ], {"A": "the coefficient in the balanced equation does not tell the order. Order is found by experiment.",
        "C": "a straight line for 1/[H₂O₂] versus time means **second** order.",
        "D": "having one reactant does not make a reaction first order."})

    item(d, 19, "B", "H₂O₂ decomposition is thermodynamically favorable. Signs of ΔG° and ΔS°?", [
        "Favorable means **ΔG° < 0**. The reaction makes a gas (O₂) from liquid or aqueous reactants, so the number of ways to arrange the particles goes up and **ΔS° > 0**. The answer is (–, +).",
    ], {"A": "ΔG° is not positive for a favorable reaction. (Choices A and C are identical on the test.)",
        "C": "the same as A. A favorable reaction has a negative ΔG° and a gas is formed so ΔS° is positive.",
        "D": "ΔS° is positive because a gas is produced."})

    item(d, 20, "C", "8.4 kJ is transferred from a hot iron ball to 200. g of water at 50. °C. Final temperature of the water? (c = 4.2 J/g·°C)", [
        "The heat gained by the water is 8.4 kJ = 8400 J. Solve q = mcΔT for ΔT.",
        ("m", "ΔT = {q|mc} = {8400 J|200. g × 4.2 J/g·°C} = 10. °C"),
        ("m", "T_{final} = 50. °C + 10. °C = **60. °C**"),
    ], {"A": "40. °C subtracts the 10. °C change. The water gains heat, so its temperature rises.",
        "B": "51 °C is only a 1 °C change, which would need just 840 J, ten times too little.",
        "D": "70. °C doubles the change (20. °C), which would take 16.8 kJ."})


# ------------------------------------------------------------------ Part II
def lab(d, t):
    K.para(d, t, 10.5, before=5, after=1, bold=True, keep=True)


def part2(d):
    head(d, "Part II: Free Response", 13, before=14)

    # ---- 21
    K.para(d, "21.  2NO(g) + O₂(g) → 2NO₂(g), then NO(g) + NO₂(g) ⇌ N₂O₃(g) (ΔH° = –40.4 kJ/mol rxn, ΔS° = –138.5 J/(K·mol rxn), ΔG° = 0.87 kJ/mol rxn at 298 K)", 10.5, before=4, after=2, bold=True, keep=True)
    lab(d, "(a) Draw the reactant mixture.")
    say(d, "**Count the product box.** It holds 4 NO₂ and 4 NO (equimolar). The 4 NO₂ were made by the reaction, and the 4 NO are NO that did **not** react.")
    say(d, "**Work backward.** 2NO + O₂ → 2NO₂ means each NO₂ needs one NO and half an O₂. For 4 NO₂:")
    eq(d, "4 NO₂ × %s = 4 NO used          4 NO₂ × %s = 2 O₂ used" % (f("2 NO", "2 NO₂"), f("1 O₂", "2 NO₂")))
    say(d, "**Add the NO that was left over:** 4 NO used + 4 NO left over = **8 NO** in the reactant box, along with **2 O₂**. Atom check: the reactant box has 8 N and 8 + 4 = 12 O; the product box has 4 + 4 = 8 N and 4 + 8 = 12 O.")
    pp = K.para(d, after=1, left=0.3)
    pp.add_run().add_picture(FIG21, width=K.Inches(2.2))
    K.para(d, "A correct drawing: 8 NO molecules and 2 O₂ molecules (positions do not matter). Any answer with 8 NO and 2 O₂ earns full credit.", 8.5, after=3, left=0.3, color="555555", italic=True)

    lab(d, "(b)(i) Calculate K at 298 K.")
    say(d, "Use the relationship between ΔG° and K. The temperature must be in kelvin and ΔG° must be in joules, so 0.87 kJ = 870 J.")
    eq(d, "ΔG° = –RT ln K          so          ln K = –%s" % f("ΔG°", "RT"))
    eq(d, "ln K = –%s = –0.351" % f("870 J/mol", "8.314 J/(mol·K) × 298 K"))
    eq(d, "K = e^{–0.351} = **%.2f**" % K21)
    say(d, "Check with the table: ΔH° – TΔS° = –40.4 kJ – (298 K)(–0.1385 kJ/K) = +0.87 kJ, which matches the ΔG° in the table.")

    lab(d, "(b)(ii) Will P(N₂O₃) at equilibrium equal 1.0 atm? Justify.")
    say(d, "**No.** The equilibrium expression is:")
    eq(d, "K = %s = 0.70" % f("P_{N₂O₃}", "P_{NO} × P_{NO₂}"))
    say(d, "For P(N₂O₃) to be 1.0 atm, every bit of the 1.0 atm of NO and of NO₂ would have to react (the ratio is 1:1:1), leaving P(NO) = P(NO₂) = 0. The denominator would be 0 and K would be undefined, but K is a finite 0.70. Some reactant must be left, so P(N₂O₃) is less than 1.0 atm. In addition, K < 1 means that the reactants are favored at equilibrium.")
    say(d, "**Numerical check.** Let x = P(N₂O₃) at equilibrium. Then P(NO) = P(NO₂) = 1.0 – x:")
    eq(d, "%s = 0.704  →  0.704x² – 2.41x + 0.704 = 0  →  x = **%.2f atm**" % (f("x", "(1.0 – x)²"), x21))
    say(d, "(The other root of the quadratic, x = 3.1 atm, is impossible because it is larger than the 1.0 atm available.)")

    lab(d, "(c) Agree or disagree: raising the temperature increases N₂O₃ at equilibrium.")
    say(d, "**Disagree.** ΔH° = –40.4 kJ/mol rxn, so the forward reaction is exothermic. Heat is a product of the forward reaction. Adding heat (raising the temperature) shifts the equilibrium toward the reactants, to use up that heat, so there will be **less** N₂O₃. In terms of K: ΔG° = ΔH° – TΔS° gets more positive as T rises (ΔS° is negative, so –TΔS° gets bigger), so K gets smaller. For example, at 350 K (assuming ΔH° and ΔS° do not change):")
    eq(d, "ΔG° = –40.4 kJ – (350 K)(–0.1385 kJ/K) = +8.1 kJ          K = e^{–8100/(8.314 × 350)} ≈ 0.06")

    # ---- 22
    K.para(d, "22.  N₂(g) + 3H₂(g) ⇌ 2NH₃(g)     ΔH° = –92.2 kJ", 10.5, before=12, after=2, bold=True, keep=True)
    lab(d, "(a) Sign of ΔS°; justify.")
    say(d, "**ΔS° is negative.** There are 4 mol of gas on the reactant side (1 + 3) and 2 mol of gas on the product side. Fewer gas particles have fewer ways to move and be arranged, so the system becomes more ordered.")
    lab(d, "(b) ΔG° is negative at low T and positive at high T. Explain.")
    eq(d, "ΔG° = ΔH° – TΔS°")
    say(d, "ΔH° is negative (–92.2 kJ), which favors the reaction. ΔS° is negative, so –TΔS° is a **positive** term that gets larger as T goes up. At low temperature, the –TΔS° term is small, so the negative ΔH° dominates and ΔG° < 0. At high temperature, –TΔS° becomes larger than |ΔH°|, so ΔG° > 0.")
    lab(d, "(c) Increase or decrease the volume to get more NH₃?")
    say(d, "**Decrease the volume.** Decreasing the volume raises the pressure (and the concentrations of all the gases). By Le Chatelier's principle, the system shifts to relieve the stress by reducing the pressure, which means producing fewer moles of gas. The product side has 2 mol of gas compared to 4 mol on the reactant side, so the equilibrium shifts to the right and more NH₃ forms.")
    lab(d, "(d) Why is no measurable NH₃ made when N₂ and H₂ are mixed?")
    say(d, "The reaction is thermodynamically favorable at room temperature (part (b) says ΔG° is negative at low temperature), but it is extremely **slow**. The N≡N triple bond is very strong, so the reaction has a very large activation energy. At room temperature very few collisions have enough energy to break the bond, so the reaction rate is essentially zero. Thermodynamics tells us if a reaction can happen, and kinetics tells us how fast.")

    # ---- 23
    K.para(d, "23.  MgO(s) + HCl(aq) in a coffee-cup calorimeter, four trials", 10.5, before=12, after=2, bold=True, keep=True)
    lab(d, "(a) Net ionic equation.")
    say(d, "MgO is a solid, so it is written as a formula. HCl is a strong acid, so it is written as H⁺ (and Cl⁻, which does not change, so it is left out). MgCl₂ is soluble, so the Mg²⁺ is written as an ion and the Cl⁻ is left out. Water is a liquid.")
    eq(d, "**MgO(s) + 2H⁺(aq) → Mg²⁺(aq) + H₂O(l)**")
    lab(d, "(b) Limiting reactant in all four trials.")
    say(d, "Compare the moles of each reactant, then divide by the coefficients.")
    eq(d, "0.50 g MgO × %s = %.4f mol MgO          100.0 mL × %s = 0.100 mol HCl" % (f("1 mol MgO", "40.31 g MgO"), n50, f("1.0 mol H⁺", "1000 mL")))
    eq(d, "MgO (largest trial): %s = %.4f          HCl: %s = 0.050" % (f("%.4f" % n50, "1"), n50, f("0.100", "2")))
    say(d, "**MgO is limiting.** Even the larger sample (0.50 g, 0.0124 mol) needs only 0.0248 mol of HCl, which is much less than the 0.100 mol that is available, so HCl is in excess. The smaller sample (0.25 g) is limiting by an even bigger margin.")
    lab(d, "(c) Which trial is inconsistent?")
    say(d, "Find ΔT for each trial and compare trials that used the same mass of MgO:")
    K.para(d, "Trial 1 (0.25 g): ΔT = 26.5 – 25.5 = 1.0 °C.      Trial 2 (0.50 g): ΔT = 29.0 – 25.0 = 4.0 °C.      Trial 3 (0.25 g): ΔT = 28.0 – 26.0 = 2.0 °C.      Trial 4 (0.50 g): ΔT = 28.1 – 24.1 = 4.0 °C.", 10, after=2, left=0.5)
    say(d, "The same amount of limiting reactant in the same volume should give the same ΔT. Trials 2 and 4 agree (4.0 °C for 0.50 g). Trials 1 and 3 both used 0.25 g, so they should match, and half the MgO should give half the temperature change (about 2.0 °C). Trial 3 fits that pattern and Trial 1 does not, so **Trial 1 is the outlier** (draw a line through it).")
    lab(d, "(d) Magnitude of q in one trial.")
    say(d, "Using Trial 2. The mass of the solution is 100.0 mL × 1.0 g/mL = 100.0 g.")
    eq(d, "q = mcΔT = 100.0 g × %s × 4.0 °C = **1.7 × 10³ J**  (%d J)" % (f("4.18 J", "g·°C"), round(q23)))
    say(d, "Any of Trials 2, 3 or 4 is acceptable. Trial 3 gives 836 J for 0.25 g and Trial 4 gives 1672 J for 0.50 g.")
    lab(d, "(e) Experimental ΔH rxn in kJ/mol.")
    say(d, "The solution gained the heat, so the reaction released it, and ΔH is negative. Divide by the moles of the limiting reactant (MgO) from the same trial.")
    eq(d, "0.50 g MgO × %s = %.4f mol MgO" % (f("1 mol MgO", "40.31 g MgO"), n50))
    eq(d, "ΔH_{rxn} = –%s × %s = **–135 kJ/mol**" % (f("1672 J", "%.4f mol" % n50), f("1 kJ", "1000 J")))
    say(d, "Trial 3 gives the same value: –(836 J ÷ 0.00620 mol) = –135 kJ/mol.")
    lab(d, "(f) Accepted value of ΔH° rxn from the enthalpies of formation.")
    say(d, "ΔH° rxn = (sum of ΔHf° of products) – (sum of ΔHf° of reactants), with each value multiplied by its coefficient.")
    eq(d, "ΔH° = [(–467) + (–286)] – [(–602) + 2(0)] = –753 – (–602) = **–151 kJ/mol**")
    say(d, "The experimental value (–135 kJ/mol) is less negative than the accepted value (–151 kJ/mol). That is expected, because a coffee-cup calorimeter loses a little heat to the air and the cup, so the measured temperature rise is a bit too small.")


def build():
    d = K.new_doc("AP Chemistry  •  Thermodynamics Sample Test  •  Worked Answer Key")
    K.para(d, "Thermodynamics Sample Test", 18, after=0, bold=True)
    K.para(d, "Worked Answer Key", 13, after=3, bold=True, color="444444")
    K.para(d, "Every problem is worked out with the setup, units and reasoning. For multiple choice, each wrong choice is explained. "
              "Calculations use stacked fractions so units can be followed. All numbers were recalculated from the data on the test.", 9.5, after=4, color="333333")
    K.heading(d, "Answers at a glance", 11, before=4)
    key = "D C A D D A A D A C C C A C D C A B B C".split()
    K.para(d, "   ".join("%d%s" % (i + 1, c) for i, c in enumerate(key)), 10, after=2)
    K.heading(d, "Notes on the test", 11, before=6)
    for t in [
        "Question 19: choices A and C are identical (+, –). The correct answer, B, is unique, so this does not change the key, but one of the repeats should probably be (–, –) or (+, +) so there are four different choices.",
        "Question 9: the second choice is labeled (c) in lowercase where it should be (B).",
        "Question 20: the specific heat of water is given as \"4.2\" without units; 4.2 J/(g·°C) is assumed.",
        "Question 21(b)(ii) can be answered in words (K < 1, and 1.0 atm of N₂O₃ would use up all the reactants) or numerically (x = 0.32 atm). The key gives both.",
        "Question 23(d): the test asks students to name the trial they used, so the key shows trial 2 and notes that trials 3 and 4 also work.",
    ]:
        K.para(d, "•  " + t, 9, after=1, left=0.2, hang=0.15)
    part1(d)
    part2(d)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "AP Chem - Thermodynamics Sample Test - WORKED ANSWER KEY.docx")
    build().save(path)
    print(path)
