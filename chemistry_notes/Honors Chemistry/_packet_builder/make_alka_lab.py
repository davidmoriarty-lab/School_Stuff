"""Builds the Unit 6 lab: percent sodium bicarbonate in an Alka-Seltzer tablet (student copy and teacher edition).

Design: one short period.  A whole tablet is dropped into 50.0 mL of vinegar in an open cup; the mass lost is the CO2 that
escapes.  Because every bicarbonate gives one CO2 (HCO3- + H+ -> H2O + CO2) no matter which acid it meets, moles NaHCO3 = moles CO2
as long as acid is in excess; vinegar supplies the excess.  The student copy is two pages (front: pre-lab and procedure;
back: data, calculations, two analysis questions).  Every number in the key is computed here.   python3 make_alka_lab.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from make_unit5_test import new_doc, footer, run, rich, fmt, shade, rule
from make_mg_lab import table, h, para, box, ans, question
from build_moles import sf, mm_exact, MASS

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Labs")
M_NAHCO3 = mm_exact("NaHCO3")                       # 84.01
M_CO2 = mm_exact("CO2")                             # 44.01
M_CITRIC = mm_exact("C6H8O7")                       # 192.14
LABEL_NAHCO3_MG, LABEL_CITRIC_MG = 1916, 1000       # the sample key uses the common original-formula label amounts

# ---------------------------------------------------------------- pre-lab practice (different numbers from the sample data)
P_CO2 = 0.850
p_mol = P_CO2 / M_CO2
p_g = p_mol * M_NAHCO3

# ---------------------------------------------------------------- sample data (teacher key)
S_CUP_VIN, S_TAB = 78.42, 3.30
S_BEFORE = round(S_CUP_VIN + S_TAB, 2)
S_AFTER = 80.76
s_co2 = round(S_BEFORE - S_AFTER, 2)
s_mol = s_co2 / M_CO2
s_g = s_mol * M_NAHCO3
s_pct = 100 * s_g / S_TAB
label_g = LABEL_NAHCO3_MG / 1000.0
s_err = 100 * abs(s_g - label_g) / label_g
theory_co2 = label_g / M_NAHCO3 * M_CO2             # what a perfect run would lose
# water-only demonstration: citric acid limits
n_nahco3 = label_g / M_NAHCO3
n_citric = (LABEL_CITRIC_MG / 1000.0) / M_CITRIC
rxn_nahco3, rxn_citric = n_nahco3 / 3, n_citric / 1
co2_water = 3 * n_citric * M_CO2
vin_mol = 50.0 * 0.05 / 60.05 * 1.0                 # mol acetic acid in 50.0 mL of 5% (w/v) vinegar
need_vin = (n_nahco3 - 3 * n_citric)                # mol bicarbonate the tablet's own acid cannot neutralize

assert abs(s_co2 - 0.96) < 1e-9 and 50 < s_pct < 60
assert rxn_citric < rxn_nahco3                       # citric acid is limiting in water
assert vin_mol > 3 * need_vin                        # 50 mL of vinegar is plenty
assert abs(theory_co2 - 1.004) < 0.01 and 0.68 < co2_water < 0.70


def f2(x): return "%.2f" % x


def build(T):
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Lab: Percent NaHCO₃ in an Alka-Seltzer Tablet" + ("  •  TEACHER EDITION" if T else ""))

    if T:
        p = fmt(d.add_paragraph(), after=2); run(p, "TEACHER EDITION: Percent NaHCO₃ in an Alka-Seltzer Tablet", 16, bold=True)
        p = fmt(d.add_paragraph(), after=3); run(p, "Prep, expected results, error sources and an optional water-versus-vinegar demonstration. The student pages with answers follow.", 9, color="555555"); rule(p)
        h(d, "Prep (about 15 minutes) and timing (one 47-minute period, about 25 minutes of student work)", 11, before=2)
        for ln in [
            "**Per group:** one whole Alka-Seltzer (or store-brand effervescent) tablet in its foil, 250 mL beaker or large plastic cup, 50 mL graduated cylinder, about 60 mL of white vinegar (5%), weighing paper, a balance that reads to 0.01 g, goggles.",
            "**Read the box:** the label lists the amount of sodium bicarbonate per tablet, and formulas differ between products (original, extra strength, store brands). The sample key uses 1,916 mg NaHCO₃ and 1,000 mg citric acid per tablet, which are the amounts I recall for the original formula; **check them against your box** and substitute your numbers. Some labels say “heat-treated sodium bicarbonate”; treat the listed amount as NaHCO₃, so the comparison with the label is approximate.",
            "**Aspirin:** the tablets contain aspirin. A student who is allergic to aspirin should not handle the tablets; have a partner do the weighing and the dropping.",
            "**Expected results:** CO₂ lost ≈ %s g for a perfect run (%s g NaHCO₃ ÷ 84.01 × 44.01); students usually get a little less (0.85 to 0.98 g) because some CO₂ stays dissolved, so percent errors of 3 to 12%% are normal. Percent NaHCO₃ by mass is about %s%% for a tablet of 3.30 g (weigh them: tablet masses vary by product)." % (
                f2(theory_co2), f2(label_g), sf(100 * label_g / S_TAB, 3)),
            "**Why vinegar and not water:** every bicarbonate gives one CO₂ whichever acid it meets, so moles CO₂ = moles NaHCO₃ only if acid is in excess. The tablet’s own citric acid can neutralize just %s mol of the %s mol of bicarbonate (it is limiting in water); the other %s mol needs vinegar. 50.0 mL of 5%% vinegar holds about %s mol of acetic acid, several times what is needed." % (
                sf(3 * n_citric, 3), sf(n_nahco3, 3), sf(need_vin, 3), sf(vin_mol, 3)),
            "**Optional demonstration (adds 5 minutes):** one group drops a tablet in 50 mL of plain water. It loses only about %s g of CO₂ because citric acid limits (analysis question 2). Put the two results side by side on the board." % f2(co2_water),
            "**Common issues:** foam overflow (use a big cup and add the tablet slowly), spray lost from a crushed or tilted tablet (keep it whole and the cup level), reading the balance before the foam settles (wait until fizzing stops and the tablet is gone), and forgetting to subtract the tablet mass from the “before” total.",
        ]:
            para(d, "•\t" + ln, 9.5, left=0.25, hang=0.25, after=2)
        h(d, "Sources of error and their direction", 11)
        for ln in ["**CO₂ stays dissolved in the liquid:** less mass lost, so NaHCO₃ comes out too low.",
                   "**Spray or tiny droplets leave the cup with the gas:** extra mass lost, so NaHCO₃ comes out too high.",
                   "**Tablet not fully dissolved or fizzing not finished:** less mass lost, too low.",
                   "**Water vapor lost to the air:** extra mass lost, a small error that makes NaHCO₃ too high.",
                   "**Other tablet ingredients:** aspirin and binders add mass that is not NaHCO₃, which is why the percent by mass is far below 100%."]:
            para(d, "•\t" + ln, 9.5, left=0.25, hang=0.25, after=1)

    # ====================================================== page: PRE-LAB + PROCEDURE
    hd = h(d, "Percent Sodium Bicarbonate in an Alka-Seltzer Tablet", 15, before=0, brk=T)
    p = fmt(d.add_paragraph(), after=2)
    run(p, "Name: ______________________________   Date: ____________   Period: ______   Partner: ______________________", 10)
    para(d, "**Purpose:** Find the mass and the percent by mass of sodium bicarbonate (NaHCO₃) in an Alka-Seltzer tablet by measuring the carbon dioxide "
            "that escapes when the tablet reacts with vinegar, and compare your result with the label.", 9.5, before=1, after=2)
    h(d, "Pre-lab (complete before lab day)", 11, before=3)
    qs = [
        ("1", "Balance the reaction of sodium bicarbonate with the acetic acid in vinegar:   ___ NaHCO₃ + ___ CH₃COOH → ___ CH₃COONa + ___ H₂O + ___ CO₂", 0.3,
         "1 NaHCO₃ + 1 CH₃COOH → 1 CH₃COONa + 1 H₂O + 1 CO₂ (every coefficient is 1: one CO₂ for each NaHCO₃)."),
        ("2", "Find the molar mass of NaHCO₃ and of CO₂.", 0.55,
         "NaHCO₃: 22.99 + 1.01 + 12.01 + 3(16.00) = **%s g/mol**;  CO₂: 12.01 + 2(16.00) = **%s g/mol**." % (f2(M_NAHCO3), f2(M_CO2))),
        ("3", "A tablet is dropped in vinegar and %s g of CO₂ escapes. Use the equation to find the mass of NaHCO₃ that reacted. Show your setup." % sf(P_CO2, 3), 1.2,
         "%s g CO₂ × (1 mol / %s g) × (1 mol NaHCO₃ / 1 mol CO₂) × (%s g / 1 mol) = **%s g NaHCO₃**" % (sf(P_CO2, 3), f2(M_CO2), f2(M_NAHCO3), sf(p_g, 3))),
        ("4", "The CO₂ leaves the open cup as a gas. Explain how the mass of the cup changes, and why that lets you find the mass of CO₂ without collecting the gas.", 1.0,
         "The cup and its contents get lighter by exactly the mass of the gas that escapes (conservation of mass: the products CO₂ plus the liquid equal the reactants). So mass lost = mass of CO₂."),
    ]
    for n, t, sp, k in qs:
        question(d, T, n, t, sp, k, size=9.5)
    h(d, "Safety and materials", 11, before=3)
    para(d, "Goggles on. Do not eat or drink in the lab. The tablet contains aspirin: tell your teacher if you are allergic and do not handle it. "
            "**Materials:** Alka-Seltzer tablet, 250 mL beaker or cup, 50 mL graduated cylinder, white vinegar, weighing paper, balance (0.01 g).", 9, after=2)
    h(d, "Procedure", 11, before=3)
    steps = [
        "Measure **50.0 mL of vinegar** and pour it into the cup. Mass the **cup + vinegar**. Record it.",
        "Mass **one whole tablet** on weighing paper (do not crush it). Record it. Read the label and record the **mg of NaHCO₃ per tablet**.",
        "Drop the tablet into the vinegar. **Keep the cup level** and swirl gently if needed. Wait until the fizzing stops and no tablet is left (2 to 3 minutes).",
        "Mass the **cup and contents** again. Record it. Pour the liquid down the sink, rinse the cup and wash your hands.",
    ]
    for i, s in enumerate(steps, 1):
        para(d, "%d.\t%s" % (i, s), 9.5, left=0.3, hang=0.3, after=1)

    # ====================================================== page: DATA + CALCULATIONS + ANALYSIS
    h(d, "Data", 12, before=0, brk=True)
    D = [["Measurement", "Value"],
         ["Volume of vinegar", "50.0 mL"],
         ["Mass of cup + vinegar", "%s g" % f2(S_CUP_VIN) if T else "g"],
         ["Mass of tablet", "%s g" % f2(S_TAB) if T else "g"],
         ["Mass of cup + vinegar + tablet, before reacting (add the two lines above; do not weigh)", "%s g" % f2(S_BEFORE) if T else "g"],
         ["Mass of cup + contents after the fizzing stops", "%s g" % f2(S_AFTER) if T else "g"],
         ["Mass of CO₂ released (before − after)", "%s g" % f2(s_co2) if T else "g"],
         ["Label: NaHCO₃ per tablet", "%d mg" % LABEL_NAHCO3_MG if T else "mg"]]
    table(d, D, [5.6, 1.6], height=0.3, size=9.5)
    h(d, "Calculations (show the setup and units)", 11, before=2)
    C = [["", "Work", "Answer"],
         ["Moles of CO₂ released", "%s g ÷ %s g/mol" % (f2(s_co2), f2(M_CO2)) if T else "", "%s mol" % sf(s_mol, 3) if T else ""],
         ["Moles of NaHCO₃ that reacted (from the equation)", "1 mol NaHCO₃ per 1 mol CO₂" if T else "", "%s mol" % sf(s_mol, 3) if T else ""],
         ["Mass of NaHCO₃ in the tablet", "%s mol × %s g/mol" % (sf(s_mol, 3), f2(M_NAHCO3)) if T else "", "%s g" % sf(s_g, 3) if T else ""],
         ["Percent NaHCO₃ by mass in the tablet", "%s g ÷ %s g × 100" % (sf(s_g, 3), f2(S_TAB)) if T else "", "%s%%" % sf(s_pct, 3) if T else ""],
         ["Percent error versus the label (label mg ÷ 1000 = g)", "|%s − %s| ÷ %s × 100" % (sf(s_g, 3), sf(label_g, 4), sf(label_g, 4)) if T else "", "%s%%" % sf(s_err, 2) if T else ""]]
    table(d, C, [3.3, 2.6, 1.3], height=0.34, size=9.5)
    h(d, "Analysis questions", 11, before=2)
    aq = [
        ("1", "Compare your mass of NaHCO₃ with the label value. Was your CO₂ loss probably too high or too low? Give one specific source of error and say which way it pushes your answer.", 1.3,
         "Sample: %s g found versus %s g on the label (%s%% error). The loss was probably a bit low: some CO₂ stays dissolved in the liquid, so less mass is lost and the NaHCO₃ comes out low. "
         "(Spray leaving the cup would push the answer high.) Accept any specific error with a consistent direction." % (sf(s_g, 3), sf(label_g, 4), sf(s_err, 2))),
        ("2", "The tablet also contains citric acid (%s g/mol), which reacts as  3NaHCO₃ + C₆H₈O₇ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂.  Use the label amounts (%d mg NaHCO₃, %d mg citric acid; use your own if different) "
              "to find the mol rxn of each and decide which is limiting if the tablet is dropped in plain water. Predict the mass of CO₂ lost in water, and explain why vinegar gives a better measurement." % (
                  f2(M_CITRIC), LABEL_NAHCO3_MG, LABEL_CITRIC_MG), 2.3,
         "Moles: NaHCO₃ = %s g ÷ %s = %s mol;  citric acid = 1.000 g ÷ %s = %s mol.\nmol rxn: NaHCO₃ = %s ÷ 3 = %s;  citric acid = %s ÷ 1 = %s. **Citric acid is limiting** in water.\n"
         "CO₂ in water = 3 × %s mol = %s mol × %s g/mol = **%s g** (versus about %s g in vinegar).\n"
         "In water the tablet’s own acid runs out before all the bicarbonate reacts, so some NaHCO₃ is left unreacted and the CO₂ loss under-counts it. Vinegar supplies extra acid, so the NaHCO₃ is the limiting reactant and all of it reacts." % (
             sf(label_g, 4), f2(M_NAHCO3), sf(n_nahco3, 3), f2(M_CITRIC), sf(n_citric, 3), sf(n_nahco3, 3), sf(rxn_nahco3, 3), sf(n_citric, 3), sf(rxn_citric, 3),
             sf(n_citric, 3), sf(3 * n_citric, 3), f2(M_CO2), sf(co2_water, 3), f2(theory_co2))),
    ]
    for n, t, sp, k in aq:
        question(d, T, n, t, sp, k, size=9.5)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for T, name in ((False, "STUDENT"), (True, "TEACHER EDITION")):
        p = os.path.join(OUT, "Unit 6 Lab - Percent NaHCO3 in an Alka-Seltzer Tablet - %s.docx" % name)
        build(T).save(p)
        print(p)
    print("sample: CO2 %s g, NaHCO3 %s g, percent %s%%, error %s%%; water CO2 %s g; perfect run %s g" % (
        f2(s_co2), sf(s_g, 3), sf(s_pct, 3), sf(s_err, 2), sf(co2_water, 3), f2(theory_co2)))
