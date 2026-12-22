"""Builds the Thermochemistry packet, "Studying the Flow of Energy" (student notes and teacher edition).

    python3 make_thermo.py

Needs python-docx, Pillow, NumPy and Matplotlib. The source is last year's Honors Thermo Topic HW in PDF Sources (topics 6.1 to
6.6 there are T.1 to T.6 here). Every answer in the key is computed in build_thermo.py. Free response only: no multiple choice
(the teacher's choice for this draft).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
import build_thermo as B
from build_thermo import sf, sci, MASS, mm_exact
import paths as _paths
from build_gases import Packet
import figs_thermo as FG

F_HEAT = FG.heating_curve(False)           # numbers only, both editions
F_PROF_S, F_PROF_T = FG.profiles(False), FG.profiles(True)
F_BONDS = FG.bonds()

PB = ('<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" '
      'w:lineRule="exact"/></w:pPr></w:p>')
SURE = "   How sure are you?  1 (guessing)    2 (pretty sure)    3 (certain)"


class ThermoPacket(Packet):
    def title(self, name, sub):
        c = para("HONORS CHEMISTRY • THERMOCHEMISTRY", sz=22, b=True, color="000000", after=0)
        c += para(name, sz=64, b=True, color="000000", before=120, after=0, line=228)
        c += para(sub, sz=26, color=INK, before=160, after=0)
        b = ('<w:top w:val="single" w:sz="36" w:space="0" w:color="000000"/><w:left w:val="nil"/>'
             '<w:bottom w:val="single" w:sz="36" w:space="0" w:color="000000"/><w:right w:val="nil"/>')
        lib.FLOW.add(1.55)
        self.emit(tbl([10080], [tr([tc(10080, c, fill="EDEDED", borders=b, mar=(200, 280, 200, 200), valign="center")],
                                   h=1.5)]))
        self.emit(spacer())

    def ansbox(self, h, label=None, ans=None):
        super().ansbox(max(0.4, h * 0.7), label, ans)

    def save(self, path, title):
        sec = self.doc.sections[0]
        runs_ = sec.footer.paragraphs[0].runs
        for r in runs_:
            if "Unit 4" in r.text:
                r.text = "  Thermochemistry: "
            elif r.text.startswith("Reactions"):
                r.text = "Studying the Flow of Energy  •"
        if self.T:
            for r in runs_:
                if r.text.strip() == "page":
                    r.text = "  TEACHER EDITION  •  page "
        self.doc.core_properties.title = title
        self.doc.save(path)


def worked(P, text):
    P.emit(tbl([10080], [tr([tc(10080, para("WORKED EXAMPLE", sz=17, b=True, color=DARK, after=40) +
                                para(text, sz=21, after=60), fill="F4F4F4", borders=left_bar(DARK),
                                mar=(50, 170, 50, 140))])]))
    lib.FLOW.add(0.8)
    P.emit(spacer())


def recall(P, text):
    P.box("COVER AND RECALL", [text])


def prob_table(P, title, items, heights):
    rows = [[n, [t] + [Ans(a) for a in ans]] for n, t, ans in items]
    P.table([504, 9576], ["", title], rows, [max(0.55, h * 0.72) for h in heights], first_bold=True)


def kJ(x, n=3):
    return sf(x, n)


def build(T):
    lib.FLOW.__init__()
    P = ThermoPacket(T)
    A = Ans

    # ============================================================ page 1
    P.title("Studying the Flow of Energy",
            "Heat, temperature, and the energy changes in reactions")
    if not T:
        P.box("HOW TO USE THIS PACKET", [
            "Write in pencil. Make a prediction before each topic, show your work with units, and use the Cover and Recall box to check yourself."])
    else:
        P.box("TEACHER EDITION", ["Answers are in the light-gray boxes and cells. Teacher notes are in the heavy-bordered boxes."],
              kind="teacher")
        P.box("TEACHER OVERVIEW", [
            "**Numbering:** topics T.1 to T.6 follow last year's Honors Thermo Topic HW (6.1 to 6.6). The unit has no number yet.",
            "**Constants:** c(ice) 2.09, c(water) 4.18, c(steam) 2.03 J/g·°C; ΔH fusion 6.01 and ΔH vaporization 40.7 kJ/mol; 22.4 L/mol at STP. "
            "Every answer is computed in code.",
            "**Homework corrections:** 6.2 #9 typo; #10 now 4580 J (was 1080, which disagreed with the table); #11 55 g (was 55 kg); "
            "#12 granite 0.80 (was 800); 6.3 #2 kept as a find-the-mistake; 6.4 #3 C₆H₁₂O₆; 6.5 #2 ΔH = −92.0 (was −46.0, per mole of NH₃); "
            "6.6 fusion and vaporization values fixed. 6.1 #5 and 6.6 #2 are not used.",
            "**No gases or IMF yet:** plateaus are explained only as the energy changing the arrangement, not the speed. No multiple choice.",
            "**Pacing (11 days):** T.1 day 1; T.2 day 2; T.3 days 3 and 4; T.4 days 5 and 6; T.5 days 7 and 8; T.6 and the lab days 9 and 10; Extra Practice day 11."],
              kind="teacher")
    P.sub("What we will learn")
    P.table([1000, 5200, 3880], ["", "Topic", "Main idea"], [
        ["T.1", "Energy, heat and temperature", "They mean different things"],
        ["T.2", "System, surroundings, endothermic and exothermic", "Which way energy flows"],
        ["T.3", "Specific heat", "Energy needed to change a temperature"],
        ["T.4", "Heating and cooling curves", "Energy needed to change state"],
        ["T.5", "Bonds and thermochemical equations", "Energy released or absorbed by reactions"],
        ["T.6", "Calorimetry", "Measuring that energy"]], 0.3)
    P.sub("By the end of this unit I can…")
    for t in [
        "Explain the difference between energy, heat and temperature.",
        "Describe a process by its system and surroundings and tell if it is endothermic or exothermic.",
        "Use q = mcΔT, with the correct sign, to find heat, mass, specific heat or a final temperature.",
        "Explain why temperature stays constant during a phase change and add up all the q's on a heating or cooling curve.",
        "Explain an exothermic or endothermic reaction by bonds breaking and bonds forming, and sketch its energy diagram.",
        "Use ΔH in kJ per mole of reaction to find the energy for a given amount of reactant or product.",
        "Use calorimeter data to find the energy of a reaction (q of the reaction = −q of the water)."]:
        lib.FLOW.add(0.2)
        P.emit(para("•  " + t, sz=21, after=40, left=360, hanging=300))
    lib.FLOW.hard_break()
    P.emit(PB)

    # ============================================================ T.1
    P.topic("T.1", "Energy, Heat and Temperature",
            "energy • heat • temperature")
    P.box("PREDICT FIRST", [
        "Two beakers of water are both at **70 °C**. One holds 100 mL and the other 50 mL. Which has the **higher temperature**? "
        "Which has **more thermal energy**?"])
    P.ansbox(0.75, "My prediction:" + SURE, [
        "Same temperature (70 °C). The 100 mL beaker has twice as much thermal energy, because it holds twice as many particles."])
    P.box("HAND WARMER", [
        "A hand warmer is a pouch of iron powder, salt, water and carbon. It stays hot for hours with no flame. "
        "**Where does the energy come from?** We will put a number on it in T.5."])
    P.ansbox(0.6, "My idea:", ["It was stored in the chemical bonds of the iron and oxygen (chemical energy). When the iron rusts, "
                              "energy is released as heat."])
    P.sub("Key vocabulary (write each definition in your own words)")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Energy", [A("The ability to do work or cause change. Kinetic (motion) and potential (stored), e.g. chemical.")],
         A("a moving ball; gasoline")],
        ["Temperature", [A("A measure of the average kinetic energy of the particles (how fast they move on average).")],
         A("hot tea vs iced tea")],
        ["Heat (q)", [A("Energy that moves from a hotter object to a colder one because of the temperature difference.")],
         A("hand → ice cube")]], [0.42, 0.42, 0.42], term_col=True)
    P.q(1, "Look back at your prediction about the two beakers. Explain why the 100 mL beaker holds more thermal energy "
           "even though both beakers are at 70 °C.")
    P.ansbox(0.6, ans=["Temperature is the average kinetic energy of the particles, and that is the same in both. The 100 mL beaker has twice "
                       "as many particles, so it holds twice the total energy."])
    P.q(2, "Two cups each hold 100 mL of water, one at 20 °C and one at 80 °C. Compare how the particles move in each cup. "
           "If the cups are placed in contact, which way does energy flow, and when does it stop?")
    P.ansbox(0.6, ans=["The particles in the 80 °C water move faster on average. Energy flows from the hot water to the cold water until both "
                       "are at the same temperature."])
    P.q(3, "A cup of 90 °C tea sits in a 20 °C room. Using the words particles, energy, heat and temperature, "
           "describe what happens to the particles of the tea and the air.")
    P.ansbox(1.0, ans=["Fast-moving tea particles collide with slower particles of the cup and air and pass energy to them. "
                       "Heat flows from the tea to the cooler surroundings; the tea's temperature (average kinetic energy) falls "
                       "until it matches the room."])
    P.q(4, "The coldest possible temperature is 0 K (absolute zero). Describe the motion of the particles at 0 K and "
           "explain why nothing can be colder.")
    P.ansbox(0.75, ans=["The particles have the least possible motion (almost no kinetic energy). Temperature measures average "
                        "kinetic energy, and you cannot have less than none, so there is no colder temperature."])
    P.box("TEACHER NOTE: T.1", [
        "Demo: weigh a hand warmer before and after opening it (about 40 g; iron is 40 to 60 percent). "
        "Misconception: the bigger beaker is hotter. Temperature is an average, so it does not depend on the amount."], kind="teacher")
    recall(P, "Cover the page. Explain heat vs. temperature.")

    # ============================================================ T.2
    lib.FLOW.hard_break()
    P.emit(PB)
    P.topic("T.2", "System, Surroundings, Endothermic and Exothermic",
            "system • surroundings • endothermic • exothermic")
    P.box("BIG IDEA", [
        "**System:** what we study. **Surroundings:** everything else. Energy that leaves one enters the other. "
        "**Endothermic:** the system absorbs energy. **Exothermic:** the system releases energy."])
    P.sub("Key vocabulary (write each definition in your own words)")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["System", [A("The part of the universe we focus on (the particles that react or change).")],
         A("the ice cube")],
        ["Surroundings", [A("Everything outside the system. When the system gains energy the surroundings lose it, and the reverse.")],
         A("your hand and the air")],
        ["Endothermic", [A("Energy flows into the system. The surroundings get colder (feels cold).")], A("ice melting")],
        ["Exothermic", [A("Energy flows out of the system. The surroundings get warmer (feels hot).")], A("a candle burning")]],
            [0.42, 0.42, 0.42, 0.42], term_col=True)
    P.sub("Sort each process")
    rows = [
        ["1", "An ice cube melts on your hand", "the ice", A("endothermic"), A("hand → ice")],
        ["2", "A hand warmer works", "the chemicals in the pouch", A("exothermic"), A("pouch → hand")],
        ["3", "An instant cold pack feels cold", "the chemicals in the pack", A("endothermic"), A("your skin → pack")],
        ["4", "Water freezes in the freezer", "the water", A("exothermic"), A("water → freezer air")],
        ["5", "Steam condenses on a cold mirror", "the steam", A("exothermic"), A("steam → mirror")],
        ["6", "A candle burns", "the wax and oxygen", A("exothermic"), A("flame → air")],
        ["7", "A plant makes glucose (photosynthesis)", "the CO₂ and H₂O", A("endothermic"), A("sunlight → plant")],
        ["8", "Baking soda and vinegar mixed in a cup, the cup gets cold", "the baking soda and vinegar", A("endothermic"),
         A("cup and hand → mixture")]]
    P.table([360, 3460, 2400, 1800, 2060], ["#", "Process", "System", "Endo or exo?", "Heat flows from → to"],
            [[r[0], r[1], A(r[2]), r[3], r[4]] for r in rows], 0.42)
    P.q(1, "A student places an ice cube on their hand. Describe what happens using these words: **energy, temperature, "
           "system, surroundings, endothermic or exothermic.** Draw a diagram with an arrow for the flow of energy.")
    P.ansbox(1.9, "Explanation and diagram:", [
        "The ice (system) absorbs energy from the hand (surroundings), an endothermic process. Energy flows from the warmer hand "
        "to the colder ice, so the hand's temperature drops (it feels cold) and the ice particles gain energy and melt.",
        "Diagram: ice cube labelled SYSTEM, hand labelled SURROUNDINGS, arrow labelled “energy (heat)” from hand to ice."])
    P.box("TEACHER NOTE: T.2", [
        "Feeling cold means the surroundings lost energy. Have students say \"energy flows from ___ to ___\" every time."],
          kind="teacher")
    recall(P, "Cover the page. Define system and surroundings and give an endothermic and an exothermic example.")

    # ============================================================ T.3
    P.topic("T.3", "Specific Heat",
            "specific heat • q = mcΔT")
    P.box("PREDICT FIRST", [
        "The same energy is added to 100 g of lead and 100 g of aluminum. Which gets hotter, and why?"])
    P.ansbox(0.6, "My prediction:" + SURE, ["The lead. It takes less energy to warm lead (lower specific heat), so the same energy gives lead a bigger temperature change."])
    P.box("BIG IDEA", [
        "**Specific heat (c)** is the energy needed to raise 1 g of a substance by 1 °C.",
        "**q = m · c · ΔT**      q = heat (J)    m = mass (g)    c = specific heat (J/g·°C)    ΔT = T final − T initial (°C)",
        "q is **+** when the substance absorbs energy and **−** when it releases energy."])
    P.table([2000, 1700], ["Substance", "c (J/g·°C)"], [[n, "%.4f" % c] for n, c in B.SPECIFIC] +
            [["Liquid water", "4.18"]], 0.27, first_bold=False)
    P.q(1, "Use the table: which metal needs the **least** energy to raise its temperature, and which needs the **most**? "
           "If 2 g of each metal receive the same energy, which ends up hottest?")
    P.ansbox(0.6, ans=["Least: lead (0.1289). Most: aluminum (0.9012). With the same energy, lead gets hottest (smallest c, biggest ΔT)."])
    worked(P, "200. g of water is heated from 24.0 °C to 100.0 °C to make a cup of tea. How much heat is added?")
    P.ansbox(0.85, "Work it out here:", [
        "ΔT = 100.0 − 24.0 = 76.0 °C",
        "q = m c ΔT = (200. g)(4.18 J/g·°C)(76.0 °C) = **%s J** (absorbed, so positive)" % sci(B.w_q, 3)])
    P.box("FIND THE MISTAKE", [
        "A student finds the heat needed to warm 50.0 g of tin (c = 0.2167 J/g·°C) from 25.0 °C to 40.0 °C:  "
        "q = (50.0)(0.2167)(25.0 − 40.0) = −163 J.  Which step is wrong, and what is the correct answer?"])
    P.ansbox(0.7, ans=["ΔT must be final − initial = 40.0 − 25.0 = +15.0 °C. The student reversed it. q = +%s J (the tin absorbs energy as it warms)." % sf(B.s_tin_ok, 3)])
    prob_table(P, "Practice (show given, equation, substitution and answer with units)", [
        ("2", "How much heat is needed to warm 550.0 g of wood (c = 2.03 J/g·°C) from −15.0 °C to 10.0 °C?",
         ["q = (550.0)(2.03)(25.0) = **%s J**" % sci(B.s_wood, 3)]),
        ("3", "A 100.0 g sample absorbs 2505 J and warms from 10.0 °C to 70.0 °C. What is its specific heat?",
         ["c = q / (m ΔT) = 2505 / (100.0 × 60.0) = **%s J/g·°C**" % sf(B.s_c, 3)]),
        ("4", "What mass of water absorbs 2230 J while warming from 34.0 °C to 100.0 °C?",
         ["m = q / (c ΔT) = 2230 / (4.18 × 66.0) = **%s g**" % sf(B.s_m, 3)]),
        ("5", "A 140.0 g block of aluminum cools from 98.4 °C to 62.2 °C and releases 4580 J. Find its specific heat. "
              "Does it agree with the table?",
         ["ΔT = 62.2 − 98.4 = −36.2 °C;  c = q / (m ΔT) = (−4580) / (140.0 × −36.2) = **%s J/g·°C**; yes, it agrees with 0.9012 "
          "(the signs cancel)." % sf(B.s_al, 3)]),
        ("6", "A 55 g block of metal (c = 0.45 J/g·°C) starts at 15.0 °C. What is its final temperature after 450 J of heat are added?",
         ["ΔT = q / (m c) = 450 / (55 × 0.45) = %s °C;  T final = 15.0 + %s = **%s °C**" % (sf(B.s_blockdT, 2), sf(B.s_blockdT, 2), sf(B.s_blockTf, 2))]),
        ("7", "Granite has a specific heat of 0.80 J/g·°C. What mass of granite stores 150,000 J when its temperature rises by 15.5 °C?",
         ["m = q / (c ΔT) = 150,000 / (0.80 × 15.5) = **%s g**" % sci(B.s_granite, 2)])],
               [0.9, 0.9, 0.9, 1.0, 1.0, 0.9])
    P.q(8, "Water has a high specific heat (4.18 J/g·°C). Give one everyday example of this (a beach, a pot on a stove) and "
           "explain it with q = mcΔT.")
    P.ansbox(0.75, ans=["At the beach the sand is hot but the water is cool. Sand has a much lower c, so the same sunlight gives it a larger ΔT. "
                        "Water needs much more energy for the same temperature change."])
    P.box("TEACHER NOTE: T.3", [
        "Common errors: ΔT backwards, and mixing J with kJ. Corrected: #5 (4580 J), #6 (55 g), #7 (0.80)."],
          kind="teacher")
    recall(P, "Cover the page. Write q = mcΔT and give the unit of each variable.")

    # ============================================================ T.4
    P.topic("T.4", "Heating and Cooling Curves",
            "phase changes • the five q's • fusion and vaporization")
    P.box("PREDICT FIRST", [
        "Ice is heated steadily. The temperature stays at 0 °C for a long time while heating continues. Where is the energy going?"])
    P.ansbox(0.65, "My prediction:" + SURE, ["The energy is being used to melt the ice (change how the particles are arranged), not to make the particles move faster."])
    P.box("BIG IDEA", [
        "**Slope:** the particles speed up, so the temperature rises: **q = m c ΔT.**",
        "**Plateau:** the energy changes the arrangement of the particles, not their speed, so the temperature stays constant: "
        "**q = n ΔH.**"])
    P.box("CONSTANTS FOR WATER", [
        "c(ice) = 2.09 J/g·°C     c(liquid) = 4.18 J/g·°C     c(steam) = 2.03 J/g·°C     molar mass = 18.02 g/mol",
        "Enthalpy of fusion (melting or freezing): **6.01 kJ/mol**      Enthalpy of vaporization (boiling or condensing): **40.7 kJ/mol**"])
    P.sub("Key vocabulary (write each definition in your own words)")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Enthalpy of fusion (ΔH fus)", [A("Energy needed to melt 1 mole of a solid at its melting point (released when it freezes).")],
         A("6.01 kJ/mol for ice")],
        ["Enthalpy of vaporization (ΔH vap)", [A("Energy needed to boil 1 mole of a liquid at its boiling point (released when it condenses).")],
         A("40.7 kJ/mol for water")]], [0.45, 0.45], term_col=True)
    P.sub("The staircase of q's")
    P.figure(F_HEAT, 4.3, "Heating 12.0 g of ice at −15 °C to steam at 115 °C (not to scale). Each numbered part is one q.")
    P.table([700, 2500, 3300, 3580], ["q", "What is happening?", "Matter present", "Equation to use"], [
        [("q₁"), A("ice warms"), A("solid"), A("q = m c ΔT, with c(ice)")],
        [("q₂"), A("ice melts (plateau at 0 °C)"), A("solid and liquid"), A("q = n ΔH fus")],
        [("q₃"), A("liquid warms 0 → 100 °C"), A("liquid"), A("q = m c ΔT, with c(liquid)")],
        [("q₄"), A("liquid boils (plateau at 100 °C)"), A("liquid and gas"), A("q = n ΔH vap")],
        [("q₅"), A("steam warms"), A("gas"), A("q = m c ΔT, with c(steam)")]], 0.36)
    P.box("HOW TO SOLVE", [
        "1.  Mark the start and end temperatures on the curve and list every part you cross.",
        "2.  One q for each slope (m c ΔT with the right c) and one for each plateau you cross (n ΔH; convert grams to moles).",
        "3.  Put every q in the same unit (kJ) and add. **Cooling:** same parts, in reverse order, and every q is negative."])
    ex = B.ex
    worked(P, "How much energy is needed to turn 12.0 g of ice at −15 °C into steam at 115 °C?")
    P.ansbox(1.5, "Work it out here:", [
        "n = 12.0 g / 18.02 g/mol = %s mol" % sf(B.ex_n, 3),
        "q₁ = (12.0)(2.09)(15) = %s kJ     q₂ = (%s mol)(6.01) = %s kJ     q₃ = (12.0)(4.18)(100.) = %s kJ" % (
            sf(ex[0][1], 3), sf(B.ex_n, 3), sf(ex[1][1], 3), sf(ex[2][1], 3)),
        "q₄ = (%s mol)(40.7) = %s kJ     q₅ = (12.0)(2.03)(15) = %s kJ" % (sf(B.ex_n, 3), sf(ex[3][1], 3), sf(ex[4][1], 3)),
        "total = **%s kJ**" % sf(B.ex_total, 3)])
    P.q(1, "Boiling takes about seven times as much energy per mole as melting (40.7 vs 6.01 kJ/mol). Suggest why, "
           "based on what the particles do in each change.")
    P.ansbox(0.75, ans=["Melting only loosens the particles so they can slide past each other, but they stay together. Boiling separates "
                        "them completely, which takes much more energy."])
    P.box("FIND THE MISTAKE", [
        "A student heats 2.50 g of ice from −15 °C to −5 °C and writes q = (2.50)(4.18)(10.0) = 105 J. Is the student right? "
        "If not, what should change?"])
    P.ansbox(0.7, ans=["No. The sample is ice, so use c(ice) = 2.09: q = (2.50)(2.09)(10.0) = %s J. The 4.18 is for liquid water." % sf(B.ice_ok, 3)])
    pr1, pr2 = B.pr1, B.pr2
    prob_table(P, "Practice (list your q's first)", [
        ("2", "25.0 g of water is heated from 75.0 °C to 115.0 °C. (a) How many q's are needed, and which parts of the curve? "
              "(b) Calculate each q and the total energy in kJ.",
         ["(a) 3: liquid warms to 100 °C, boiling, steam warms to 115 °C.",
          "q₁ = (25.0)(4.18)(25.0) = %s kJ;  q₂ = (25.0/18.02)(40.7) = %s kJ;  q₃ = (25.0)(2.03)(15.0) = %s kJ" % (
              sf(pr1[0][1], 3), sf(pr1[1][1], 3), sf(pr1[2][1], 3)),
          "total = **%s kJ**" % sf(B.pr1_total, 3)]),
        ("3", "15.0 g of water vapor is cooled from 105.0 °C to 85.0 °C. Calculate the total change in energy in kJ. "
              "(Cooling: watch the signs.)",
         ["3 q's, all negative: steam cools to 100 °C, condenses, liquid cools to 85 °C.",
          "q₁ = (15.0)(2.03)(−5.0) = %s kJ;  q₂ = −(15.0/18.02)(40.7) = %s kJ;  q₃ = (15.0)(4.18)(−15.0) = %s kJ" % (
              sf(pr2[0][1], 3), sf(pr2[1][1], 3), sf(pr2[2][1], 3)),
          "total = **%s kJ** (released)" % sf(B.pr2_total, 3)])],
               [1.45, 1.45])
    P.box("TEACHER NOTE: T.4", [
        "Explain plateaus only as arrangement, not speed (no IMFs yet). Common error: using mcΔT on a plateau. "
        "In J/g, fusion is about 334 and vaporization about 2260."],
          kind="teacher")
    recall(P, "Cover the page. Sketch a heating curve and name the equation for each part.")

    # ============================================================ T.5
    P.topic("T.5", "Bonds and Thermochemical Equations",
            "bond breaking and forming • ΔH per mole of reaction • energy diagrams")
    P.box("BIG IDEA", [
        "Breaking bonds **takes** energy. Forming bonds **releases** energy. If more is released than was taken, the reaction is "
        "**exothermic** (ΔH negative). If less, it is **endothermic** (ΔH positive)."])
    P.figure(F_BONDS, 6.9, "Methane burning, CH₄ + 2 O₂ → CO₂ + 2 H₂O. Every line is one bond.")
    P.table([3400, 3200, 3480], ["", "Bonds in the reactants", "Bonds in the products"], [
        ["Which bonds, and how many?", A("4 C–H and 2 O=O: 6 bonds"), A("2 C=O and 4 O–H: 6 bonds")],
        ["Breaking or forming? Energy absorbed or released?", A("broken; energy absorbed"), A("formed; energy released")]], 0.6)
    P.q(1, "Six bonds are broken and six are formed, yet burning methane is strongly exothermic. What does that tell you about the "
           "bonds in the products compared to the bonds in the reactants?")
    P.ansbox(0.7, ans=["The new bonds (C=O and O–H) are stronger overall, so forming them releases more energy than breaking the C–H and "
                       "O=O bonds absorbed. The difference is released as heat."])
    P.sub("Key vocabulary (write each definition in your own words)")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Enthalpy of reaction (ΔH)", [A("The heat absorbed or released by a reaction (at constant pressure). Negative = exothermic, positive = endothermic.")],
         A("ΔH = −2043 kJ/mol rxn")],
        ["mol rxn", [A("One time the reaction as written, with the coefficients as the number of moles.")],
         A("C₃H₈ + 5 O₂ → ... is 1 mol rxn")],
        ["Activation energy (Eₐ)", [A("The energy the reactants must gain to start the reaction (the top of the hill).")],
         A("match head needs a strike")]], [0.42, 0.42, 0.42], term_col=True)
    P.box("HOW TO USE ΔH", [
        "ΔH is per **mole of reaction** (the equation as written). grams or liters → moles of the substance → **mol rxn** "
        "(divide by its coefficient) → **× ΔH = kJ.**"])
    worked(P, "The hand warmer: iron rusts in the pouch,  4 Fe + 3 O₂ → 2 Fe₂O₃   ΔH = −1648 kJ/mol rxn.  "
              "A warmer holds 24.0 g of iron. How much energy does it release? How much could that warm 1000. g of water?")
    P.ansbox(1.0, "Work it out here:", [
        "24.0 g Fe × (1 mol / 55.85 g) = %s mol Fe;  ÷ 4 = %s mol rxn" % (sf(B.fe_n, 3), sf(B.fe_rxn, 3)),
        "q = (%s mol rxn)(−1648 kJ/mol rxn) = **%s kJ** (released)" % (sf(B.fe_rxn, 3), sf(B.fe_q, 3)),
        "ΔT = q / (m c) = 177,000 J / (1000. g × 4.18 J/g·°C) = **%s °C**" % sf(B.fe_dT, 3)])
    P.sub("Propane:   ___ C₃H₈ + ___ O₂ → ___ CO₂ + ___ H₂O      ΔH = −2043 kJ/mol rxn")
    prob_table(P, "Balance, then answer", [
        ("a", "Balance the equation. Is the reaction endothermic or exothermic? Justify.",
         ["C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O.  Exothermic: ΔH is negative (energy is released)."]),
        ("b", "How much energy is released when 0.150 mol of O₂ is used up (excess propane)?",
         ["0.150 mol O₂ × (1 mol rxn / 5 mol O₂) × (−2043 kJ / 1 mol rxn) = **−%s kJ** (%s kJ released)" % (sf(B.pb, 3), sf(B.pb, 3))]),
        ("c", "How many grams of propane burn if 3525 kJ are released?",
         ["3525 kJ × (1 mol rxn / 2043 kJ) × (1 mol C₃H₈ / 1 mol rxn) × (44.11 g / 1 mol) = **%s g C₃H₈**" % sf(B.pc_g, 3)])],
               [0.7, 0.85, 1.1])
    P.sub("Photosynthesis:   ___ CO₂ + ___ H₂O → ___ C₆H₁₂O₆ + ___ O₂      ΔH = +2814 kJ/mol rxn")
    prob_table(P, "Balance, then answer", [
        ("d", "Balance the equation. Endothermic or exothermic? Justify.",
         ["6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂.  Endothermic: ΔH is positive (energy is absorbed from sunlight)."]),
        ("e", "How many grams of CO₂ react if 755 kJ are absorbed?",
         ["755 kJ × (1 mol rxn / 2814 kJ) × (6 mol CO₂ / 1 mol rxn) × (44.01 g / 1 mol) = **%s g CO₂**" % sf(B.ph_b_g, 3)]),
        ("f", "A mature oak makes 274 L of O₂ per day (use 22.4 L/mol, STP). How much energy does it absorb?",
         ["274 L × (1 mol / 22.4 L) = %s mol O₂;  × (1 mol rxn / 6 mol O₂) × (2814 kJ / 1 mol rxn) = **%s kJ**" % (sf(B.ph_c_mol, 4), sci(B.ph_c_kJ, 3))])],
               [0.7, 1.1, 1.1])
    P.q(2, "Sketch an energy diagram for each reaction. Label the **reactants, products, activation energy (Eₐ) and ΔH.**")
    P.figure(F_PROF_T if T else F_PROF_S, 6.9)
    P.box("TEACHER NOTE: T.5", [
        "No bond energy values are used. 6.4 #3 corrected to C₆H₁₂O₆. Propane's ΔH is for H₂O(g)."], kind="teacher")
    recall(P, "Cover the page. Explain why burning is exothermic in terms of bonds.")

    # ============================================================ T.6
    P.topic("T.6", "Calorimetry",
            "q(reaction) = −q(water)")
    P.box("PREDICT FIRST", [
        "How could you measure the energy of a reaction using only a container, water and a thermometer?"])
    P.ansbox(0.65, "My prediction:" + SURE, ["Run the reaction so the energy goes into a known mass of water and measure the temperature rise."])
    P.box("BIG IDEA", [
        "If no energy is lost to the air, **q(reaction) = −q(water).**",
        "1.  q(water) = m c ΔT        2.  q(reaction) = −q(water)        3.  ΔH = q(reaction) ÷ mol rxn"])
    worked(P, "A student burns 3.75 g of methane, CH₄ + 2 O₂ → CO₂ + 2 H₂O, under a beaker with 1000. g of water. The water warms "
              "from 22.0 °C to 66.8 °C. Find ΔH in kJ/mol rxn.")
    P.ansbox(1.3, "Work it out here:", [
        "mol rxn = 3.75 g CH₄ × (1 mol / 16.05 g) × (1 mol rxn / 1 mol CH₄) = %s mol rxn" % sf(B.me_rxn, 3),
        "q(water) = (1000.)(4.18)(66.8 − 22.0) = %s kJ (absorbed)" % sf(B.me_qw, 3),
        "q(reaction) = −%s kJ;   ΔH = −%s kJ / %s mol rxn = **%s kJ/mol rxn**" % (
            sf(B.me_qw, 3), sf(B.me_qw, 3), sf(B.me_rxn, 3), sf(-B.me_dH, 3))])
    P.sub("Ammonia:   N₂ + 3 H₂ → 2 NH₃      ΔH = −92.0 kJ/mol rxn")
    P.note("Nitrogen and hydrogen react in a chamber under a beaker of water. Assume all the energy goes to the water.", 21)
    prob_table(P, "Answer", [
        ("a", "5.0 g of H₂ react with excess N₂. Find the energy of the reaction and say endothermic or exothermic.",
         ["5.0 g H₂ × (1 mol / 2.02 g) × (1 mol rxn / 3 mol H₂) × (−92.0 kJ / 1 mol rxn) = **−%s kJ**: exothermic (energy released)" % sf(B.am_q, 2)]),
        ("b", "The water is 250.0 g at 25.0 °C. What is its final temperature?",
         ["q = 75.9 kJ = 75,900 J;  ΔT = q / (m c) = 75,900 / (250.0 × 4.18) = %s °C;  T final = **%s °C**" % (sf(B.am_dT, 3), sf(B.am_Tf, 2))]),
        ("c", "How many grams of H₂ must react to bring that water from 25.0 °C to its boiling point?",
         ["q = (250.0)(4.18)(75.0) = %s kJ;  ÷ 92.0 = %s mol rxn;  × 3 mol H₂ × 2.02 g = **%s g H₂**" % (
             sf(B.am_need, 3), sf(B.am_need / 92.0, 3), sf(B.am_g, 3))])],
               [0.85, 0.95, 1.0])
    P.q(1, "In a real calorimeter some energy always escapes to the air. Will a student's measured ΔH be **larger or smaller in "
           "size** than the true value? Explain.")
    P.ansbox(0.7, ans=["Smaller in size. The water gains less energy than the reaction released, so q(water) and the calculated ΔH are "
                       "too small in magnitude (the temperature rise is lower than it should be)."])
    P.box("LAB CORNER  •  dissolving a salt", [
        "You will dissolve calcium chloride and ammonium nitrate in water. **Predict:** which feels hot, which feels cold, and is each "
        "endothermic or exothermic? What is the system?"])
    P.ansbox(0.8, "My prediction:" + SURE, ["CaCl₂ gets hot (exothermic: energy leaves the system into the water); NH₄NO₃ gets cold "
                                          "(endothermic: it absorbs energy from the water). The system is the salt dissolving; the water is the surroundings."])
    P.box("TEACHER NOTE: T.6", [
        "6.5 #2 corrected to −92.0 kJ/mol rxn. Part b is 97.6 °C unrounded (98 °C to 2 sig figs), so the water does not boil."],
          kind="teacher")
    recall(P, "Cover the page. List the three calorimetry steps.")

    # ============================================================ Extra practice
    P.topic("EXTRA", "Extra Practice", "mixed problems: choose the method yourself")
    prob_table(P, "Mixed problems", [
        ("1", "How much energy is needed to melt 30.0 g of ice at 0.0 °C and warm the water to 20.0 °C?",
         ["q₁ = (30.0/18.02)(6.01) = %s kJ;  q₂ = (30.0)(4.18)(20.0) = %s kJ;  total = **%s kJ**" % (sf(B.x1_melt, 3), sf(B.x1_warm, 3), sf(B.x1, 3))]),
        ("2", "4.50 g of magnesium burn:  2 Mg + O₂ → 2 MgO,  ΔH = −1204 kJ/mol rxn. The energy goes into 500. g of water. "
              "By how many °C does the water warm?",
         ["4.50 g Mg × (1 mol/24.31 g) × (1 mol rxn / 2 mol Mg) = %s mol rxn;  q = %s kJ released" % (sf(B.x2_rxn, 3), sf(B.x2_q, 3)),
          "ΔT = %s kJ ÷ [(500.)(4.18)] = **%s °C**" % (sf(B.x2_q, 3), sf(B.x2_dT, 3))]),
        ("3", "10.0 g of steam at 100 °C and 10.0 g of boiling water at 100 °C each land on 50 °C skin and cool to 50 °C. Which does more "
              "damage, and why? Show the energy released by each.",
         ["Water: (10.0)(4.18)(−50) = −%s kJ. Steam: condenses first, −(10.0/18.02)(40.7) = −%s kJ, then cools the same %s kJ." % (
             sf(B.x3_hot, 3), sf(B.x3_steam, 3), sf(B.x3_hot, 3)),
          "Steam releases about %s kJ vs %s kJ. The condensation energy dominates, so steam burns far worse." % (sf(B.x3_steam + B.x3_hot, 3), sf(B.x3_hot, 3))])],
               [1.25, 1.25, 1.35])
    P.q(4, "You pull a hot dish out of the oven. Explain, using system, surroundings and the direction of energy flow, why the "
           "dish cools and the kitchen warms slightly. Then explain what would happen to the temperatures if the dish were "
           "twice as big.")
    P.ansbox(1.1, ans=["System: the dish. Energy flows from the hot dish to the cooler air (surroundings), so the dish cools and the air warms. "
                       "A bigger dish has more particles and more total energy, so it takes longer to cool and warms the room a bit more, "
                       "but each starts and ends at the same temperatures."])
    P.q(5, "Return to the hand warmer from T.1. Explain where its energy came from and where it went, using the words bonds, "
           "exothermic, system and surroundings.")
    P.ansbox(1.1, ans=["The energy was stored in the bonds of iron and oxygen. When iron rusts, the new bonds in iron(III) oxide release more "
                       "energy than was needed to break the old ones: the reaction (the system) is exothermic, and the energy goes into "
                       "your hand and the air (the surroundings)."])

    out = os.path.join(_paths.out("thermo", "Notes"), "Thermochemistry - Studying the Flow of Energy - %s.docx" % ("TEACHER EDITION" if T else "STUDENT NOTES"))
    P.save(out, "Thermochemistry: Studying the Flow of Energy")
    return out, lib.FLOW


if __name__ == "__main__":
    for T in (False, True):
        out, fl = build(T)
        print(out)
        print("  est. pages:", fl.page, "last page fill:", round(fl.cur, 1), "in")
        for m in fl.marks:
            print("   ", m)
