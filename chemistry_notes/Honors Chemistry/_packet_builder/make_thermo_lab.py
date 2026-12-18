"""Builds the Thermochemistry lab: dissolving calcium chloride and ammonium nitrate in a foam-cup calorimeter
(thermometers, not probes). Student and teacher editions. Every number in the key comes from build_thermo.py.

    python3 make_thermo_lab.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from make_unit5_test import new_doc, footer, run, rich, fmt, shade, rule
from make_mg_lab import table, h, para, box, ans, question, header_block
import build_thermo as B
from build_thermo import sf
import figs_thermo as FG

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Labs")
CAL = FG.calorimeter()
TOT = B.LAB_WATER + B.LAB_SALT


def f1(x): return "%.1f" % x


def build(T):
    d = new_doc()
    footer(d, "Honors Chemistry  •  Thermochemistry Lab: Is Dissolving Hot or Cold?" + ("  •  TEACHER EDITION" if T else ""))
    ca, nh = B.lab_ca, B.lab_nh
    pe_ca = 100 * ca[3] / B.CACL2_DH
    pe_nh = 100 * nh[3] / B.NH4NO3_DH

    if T:
        header_block(d, "TEACHER EDITION: Is Dissolving Hot or Cold?",
                     "Prep, timing, computed sample data, error analysis and answer keys. Student pages follow (page break).")
        h(d, "Before the lab (about 20 minutes of prep)", 11, before=2)
        for ln in [
            "**Salts:** calcium chloride, **anhydrous** granules (check the label: ice-melt pellets and the dihydrate warm the water much less, "
            "and the sample numbers below will not apply). Ammonium nitrate prills. Pre-weigh %s g of each into labelled cups or weigh boats "
            "(+/− 0.05 g is fine; students record the mass they actually have). Keep ammonium nitrate away from heat and organic material; "
            "use a small quantity only." % sf(B.LAB_SALT, 3),
            "**Each group:** goggles, two foam cups and a lid (a nested pair, with a cardboard or foam lid with two holes), an alcohol or "
            "digital **thermometer** reading to 0.1 °C (not probes), a stirring rod, a 50 mL graduated cylinder, a clock or timer, "
            "and the two pre-weighed salts. Tap water at room temperature is fine: 1.00 g/mL, so 50.0 mL = 50.0 g.",
            "**Timing:** about 40 minutes including cleanup. Run the two salts back to back with one calorimeter: pour out, rinse and "
            "rest the cup for 2 minutes until the water is back to room temperature.",
            "**Safety:** goggles all period. Calcium chloride warms the water enough to be uncomfortable, not dangerous; both salts irritate "
            "eyes. Do not taste. Disposal: both solutions go down the drain with plenty of water.",
            "**Expect less than the textbook numbers:** the cup is not perfect, the thermometer is slow and the salt dissolves over about 30 "
            "seconds, so the measured |ΔH| is typically 70 to 90 percent of the accepted value. The “percent of accepted” and error "
            "questions use that.",
            "**Connection to the notes:** this is T.6 (calorimetry). q(dissolving) = −q(solution); ΔH per mole of salt. A ‘system’ question "
            "is built in: the salt dissolving is the system; the water is the surroundings.",
        ]:
            para(d, "•\t" + ln, 9.5, left=0.25, hang=0.25, after=2)
        h(d, "Sample data and key (computed, not predicted for your class)", 11)
        table(d, [
            ["", "CaCl₂", "NH₄NO₃"],
            ["Mass of salt (g)", sf(B.LAB_SALT, 3), sf(B.LAB_SALT, 3)],
            ["Mass of water (g)", f1(B.LAB_WATER), f1(B.LAB_WATER)],
            ["Initial / final temperature (°C)", "%s / %s" % (f1(B.LAB_CA[0]), f1(B.LAB_CA[1])),
             "%s / %s" % (f1(B.LAB_NH[0]), f1(B.LAB_NH[1]))],
            ["ΔT (°C)", "%+.1f" % ca[0], "%+.1f" % nh[0]],
            ["q(solution) = (water + salt)(4.18)(ΔT)", "%+.0f J" % ca[1], "%+.0f J" % nh[1]],
            ["q(dissolving) = −q(solution)", "%+.0f J" % ca[2], "%+.0f J" % nh[2]],
            ["Moles of salt (molar mass %s, %s g/mol)" % (sf(B.lab_mm_ca, 5), sf(B.lab_mm_nh, 4)), sf(B.lab_n_ca, 3), sf(B.lab_n_nh, 3)],
            ["ΔH dissolving (kJ/mol)", "%+.1f" % ca[3], "%+.1f" % nh[3]],
            ["Accepted (kJ/mol)", "%+.1f" % B.CACL2_DH, "%+.1f" % B.NH4NO3_DH],
            ["Measured as a percent of accepted", "%s%%" % sf(pe_ca, 2), "%s%%" % sf(pe_nh, 2)],
            ["Predicted ΔT with no heat loss (°C)", "%+.1f" % B.lab_pred_ca, "%+.1f" % B.lab_pred_nh],
        ], [3.4, 1.8, 1.8], size=9, fills={(i, j): "E6E6E6" for i in range(1, 11) for j in (1, 2)})
        para(d, "Sign convention reminder: the solution warms for CaCl₂ (ΔT +), so q(solution) is + and the salt (the system) lost "
                "that energy, q(dissolving) −, exothermic. NH₄NO₃ is the reverse.", 9.5)

    # ---------------------------------------------------------------- student pages
    h(d, "Lab: Is Dissolving Hot or Cold? (calorimetry)", 15, before=0, brk=T)
    if not T:
        p = fmt(d.add_paragraph(), after=2)
        run(p, "Name: ______________________________   Date: ____________   Period: ______   Partner: ______________________", 10)
    para(d, "**Purpose:** Measure the energy that moves when two salts dissolve, decide whether each process is endothermic or exothermic, "
            "and calculate ΔH in kJ per mole of salt.", 10, before=2)
    box(d, "PREDICT BEFORE YOU START", [
        "Calcium chloride (road-salt and hand-warmer type of salt) and ammonium nitrate (instant cold pack type) will each dissolve in 50 mL of water. "
        "Which will feel hot and which cold?  Is each process endothermic or exothermic?  How sure are you?  1   2   3"])
    ans_box_h = 0.55
    if T:
        ans(d, "CaCl₂: the water gets hot, so the dissolving releases energy (exothermic). NH₄NO₃: the water gets cold, so dissolving "
               "absorbs energy (endothermic).")
    else:
        sp = fmt(d.add_paragraph()); sp.paragraph_format.line_spacing = Pt(28); run(sp, " ", 4)
    box(d, "SAFETY", [
        "•\tGoggles on all period. Do not taste anything. Wash your hands after the lab.",
        "•\tCalcium chloride can warm the water a lot: do not hold the cup in your hand while it dissolves.",
        "•\tClean up spills with water. Both solutions go down the drain with plenty of water.",
    ])
    p = fmt(d.add_paragraph(), after=2)
    p.alignment = 1
    p.add_run().add_picture(CAL, width=Inches(1.9))
    para(d, "**Procedure** (do CaCl₂ first, then NH₄NO₃ in the same cup after it is rinsed and back at room temperature)", 10, before=2)
    for i, s in enumerate([
        "Nest two foam cups. Measure **50.0 mL of water** in a graduated cylinder (50.0 g) into the inner cup. Put on the lid with the thermometer.",
        "Read the temperature every 30 seconds for 2 minutes. Record the last reading as the **initial temperature** (it should hold steady).",
        "Record the **mass of the salt** from the cup. Lift the lid just enough to pour in **all** of the salt. Replace the lid and stir gently.",
        "Keep stirring. Read the temperature every 15 seconds for 2 minutes. Record the **highest** (CaCl₂) or the **lowest** (NH₄NO₃) temperature as the final temperature.",
        "Pour out, rinse the cups and thermometer and wait until the water is back to about the starting temperature. Repeat steps 1 to 4 with the other salt.",
    ], 1):
        para(d, "%d.\t%s" % (i, s), 9.5, left=0.3, hang=0.3, after=2)

    h(d, "Data and calculations", 11)
    ca_d = ["Mass of salt (g)", "Mass of water (g)", "Initial temperature (°C)", "Final temperature (°C)",
            "ΔT = T final − T initial (°C)", "q(solution) = (g water + g salt)(4.18 J/g·°C)(ΔT), in J",
            "q(dissolving) = −q(solution), in J", "Moles of salt (grams ÷ molar mass)", "ΔH dissolving = q(dissolving) ÷ moles, in kJ/mol"]
    key_ca = [sf(B.LAB_SALT, 3), f1(B.LAB_WATER), f1(B.LAB_CA[0]), f1(B.LAB_CA[1]), "%+.1f" % ca[0], "%+.0f" % ca[1], "%+.0f" % ca[2],
              sf(B.lab_n_ca, 3), "%+.1f" % ca[3]]
    key_nh = [sf(B.LAB_SALT, 3), f1(B.LAB_WATER), f1(B.LAB_NH[0]), f1(B.LAB_NH[1]), "%+.1f" % nh[0], "%+.0f" % nh[1], "%+.0f" % nh[2],
              sf(B.lab_n_nh, 3), "%+.1f" % nh[3]]
    rows = [["", "CaCl₂ (molar mass %s g/mol)" % sf(B.lab_mm_ca, 5), "NH₄NO₃ (molar mass %s g/mol)" % sf(B.lab_mm_nh, 4)]]
    for i, name in enumerate(ca_d):
        rows.append([name, key_ca[i] if T else "", key_nh[i] if T else ""])
    fills = {(i, j): "E6E6E6" for i in range(1, 10) for j in (1, 2)} if T else None
    table(d, rows, [3.3, 2.0, 2.0], height=0.3, size=9.5, fills=fills)

    h(d, "Questions", 11)
    qs = [
        ("1", "Which salt made the water warmer and which colder? Using the words **system** and **surroundings**, say where the energy went in each case "
              "and whether the dissolving process was endothermic or exothermic.", 1.0,
         "CaCl₂ warmed the water: the dissolving salt (system) released energy to the water (surroundings), so dissolving CaCl₂ is exothermic (ΔH negative). "
         "NH₄NO₃ cooled the water: the system absorbed energy from the water, so it is endothermic (ΔH positive)."),
        ("2", "Why do we say q(dissolving) = −q(solution)? Why is the sign of ΔH for NH₄NO₃ positive even though ΔT was negative?", 0.8,
         "Energy is conserved: what the solution gains, the dissolving salt loses (and the reverse). For NH₄NO₃ the solution lost energy (q(solution) negative), so the "
         "dissolving process gained it: q(dissolving) is positive, an endothermic process."),
        ("3", "The accepted ΔH values are %+.1f kJ/mol for CaCl₂ and %+.1f kJ/mol for NH₄NO₃. Find your percent of the accepted value for each. "
              "Was your measured energy larger or smaller than the accepted value?" % (B.CACL2_DH, B.NH4NO3_DH), 0.8,
         "CaCl₂: %.1f / %.1f × 100 = %s%%;  NH₄NO₃: %.1f / %.1f × 100 = %s%% (sample data). Smaller, in both cases." % (
             ca[3], B.CACL2_DH, sf(pe_ca, 2), nh[3], B.NH4NO3_DH, sf(pe_nh, 2))),
        ("4", "Name two ways energy could be lost to or gained from the room during your trial. Does each make your measured |ΔH| too large or too small? Why do we use foam cups and a lid?", 0.8,
         "Heat escapes through the cup and the lid and from the thermometer and rod, and CaCl₂'s warm solution loses energy to the air (or NH₄NO₃'s cold solution gains energy from the air). "
         "Either way the temperature change is smaller than it should be, so the measured |ΔH| is too small. Foam and a lid are poor conductors, so less energy moves in or out."),
        ("5", "A cold pack holds 50.0 g of NH₄NO₃ and 150. g of water at 22.0 °C. Using your result (or the accepted +25.7 kJ/mol), "
              "predict the final temperature. Assume c = 4.18 J/g·°C for the whole solution.", 0.9,
         "n = 50.0 g ÷ 80.04 g/mol = %s mol;  q = %s mol × 25.7 kJ/mol = %s kJ absorbed from the solution.  ΔT = −%s J ÷ [(200.)(4.18)] = %s °C;  "
         "T final = 22.0 − %s = **%s °C**" % (
             sf(50.0 / B.lab_mm_nh, 3), sf(50.0 / B.lab_mm_nh, 3), sf(50.0 / B.lab_mm_nh * 25.7, 3), sf(50.0 / B.lab_mm_nh * 25700, 3),
             sf(-50.0 / B.lab_mm_nh * 25700 / (200. * B.C_WATER), 3), sf(50.0 / B.lab_mm_nh * 25700 / (200. * B.C_WATER), 3),
             sf(22.0 - 50.0 / B.lab_mm_nh * 25700 / (200. * B.C_WATER), 2))),
        ("6", "Sketch an energy diagram for each dissolving process (energy on the vertical axis: dissolved salt vs. solid salt and water). Label ΔH.", 1.0,
         "CaCl₂: products (dissolved) lower than reactants (solid + water), ΔH < 0. NH₄NO₃: dissolved higher than the starting level, ΔH > 0."),
    ]
    for n, t, sp, k in qs:
        question(d, T, n, t, sp, k)
    if T:
        h(d, "Grading (about 20 points)", 11)
        table(d, [["Part", "Pts", "What earns them"],
                  ["Prediction", "2", "Both salts predicted with a reason (credit effort, not correctness)."],
                  ["Data and calculations", "8", "Both columns filled with units; ΔT sign right; q(dissolving) sign right; moles and kJ/mol right."],
                  ["Questions", "10", "Q1 to Q6, about 1.5 to 2 points each; Q4 and Q5 need units and a direction of error."]],
              [1.6, 0.7, 5.0], size=9)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for T, name in ((False, "STUDENT"), (True, "TEACHER EDITION")):
        p = os.path.join(OUT, "Thermochemistry Lab - Dissolving CaCl2 and NH4NO3 - %s.docx" % name)
        build(T).save(p)
        print(p)
