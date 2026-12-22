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

F_CURVES = FG.energy_curves()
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
    P.table([504, 9576], ["", title], rows, heights, first_bold=True)


def kJ(x, n=3):
    return sf(x, n)


def build(T):
    lib.FLOW.__init__()
    P = ThermoPacket(T)
    A = Ans

    # ============================================================ page 1
    P.title("Studying the Flow of Energy",
            "Where does energy go, how do we measure it, and how do we predict it?")
    if not T:
        P.box("HOW TO USE THIS PACKET", [
            "Write in pencil. Each topic starts with a **prediction**: guess first, even if you are unsure, then circle how sure you "
            "were. Wrong guesses are useful because they show you what to listen for. For every calculation show the **given with "
            "its unit, the equation, the substitution and the answer with units and the right number of significant figures.** "
            "Every topic ends with a **Cover and Recall** box: close the packet and say the answer out loud before you move on."])
    else:
        P.box("TEACHER EDITION", [
            "Everything in a light-gray box, cell or line is an answer or model response. Teacher notes (misconceptions, demos, "
            "corrections) are in the heavy-bordered boxes labeled TEACHER NOTE. Pages line up with the student packet."],
              kind="teacher")
        P.box("TEACHER OVERVIEW", [
            "**Numbering:** last year's homework (Honors Thermo Topic HW) numbered these topics 6.1 to 6.6. The notes sequence "
            "has not fixed this unit's number, so the packet calls it **Thermochemistry** and numbers the topics T.1 to T.6 "
            "(homework 6.1 = T.1 and T.2, 6.2 = T.3, 6.3 = T.4, 6.4 = T.5, 6.5 = T.6, 6.6 = the worked example in T.4 and Extra Practice).",
            "**Theme:** studying the flow of energy. Each topic answers one question: where is the energy (T.1), which way does it "
            "flow (T.2), how much moves when something warms (T.3), when it changes state (T.4), when it is stored in bonds "
            "(T.5), and how we measure it (T.6).",
            "**Answers are computed** in code from the constants below; unrounded values carry through and only the final answer "
            "is rounded to the sig figs of the data. Constants: specific heat of ice 2.09, liquid water 4.18 and steam 2.03 "
            "J/g·°C; enthalpy of fusion of water **6.01 kJ/mol**, of vaporization **40.7 kJ/mol** (100 °C); molar mass of water "
            "18.02 g/mol; 22.4 L/mol at STP; atomic masses to 0.01 g/mol.",
            "**Corrections to last year's homework (all fixed in this packet):** 6.2 #9 typo “100.0b°C”; 6.2 #10 gave 1080 J "
            "released, which makes c(Al) = 0.213 and disagrees with the table's 0.9012, so the heat is now 4580 J (c = 0.904); "
            "6.2 #11 a **55 kg** block with a J/g·°C value, now 55 g; 6.2 #12 granite at **800** J/g·°C, now 0.80; 6.3 #2 used the "
            "specific heat of liquid water for ice (kept on purpose as a find-the-mistake); 6.4 #3 “C₈H₁₂O₆”, now C₆H₁₂O₆; "
            "6.5 #2 ΔH = −46.0 kJ/mol rxn is per mole of NH₃, but the equation as written makes 2 mol, so ΔH = **−92.0**; 6.6 gave "
            "the heat of fusion as 2260 J/g (really about 334 J/g, or 6.01 kJ/mol) and the heat of vaporization with J/g·°C units. "
            "6.1 #5 (diagram of beakers P, R, S) and 6.6 #2 (pressure and boiling point) are not used.",
            "**No gases or IMF unit yet:** a plateau is explained only as “the energy changes how the particles are arranged, not "
            "how fast they move”. Do not name IMFs. T.5 retouches bond breaking and forming from the bonding unit.",
            "**No multiple choice** in this draft (teacher's choice); AP-style items can be added later.",
            "**Pacing (11 content days, benchmark day not counted):** day 1 T.1 (hook: open and weigh a hand warmer); day 2 T.2; "
            "days 3–4 T.3; days 5–6 T.4; days 7–8 T.5; days 9–10 T.6 with the lab (separate handout); day 11 Extra Practice."],
              kind="teacher")
    P.sub("What we will learn")
    P.table([1000, 5200, 3880], ["", "Topic", "The question we are asking"], [
        ["T.1", "Energy, heat and temperature", "Where is the energy?"],
        ["T.2", "System, surroundings, endothermic and exothermic", "Which way does it flow?"],
        ["T.3", "Specific heat", "How much moves when a substance warms?"],
        ["T.4", "Heating and cooling curves", "What happens when a substance changes state?"],
        ["T.5", "Bonds and thermochemical equations", "How much is stored in chemical bonds?"],
        ["T.6", "Calorimetry", "How do we measure it?"]], 0.3)
    P.sub("By the end of this unit I can…")
    for t in [
        "Explain the difference between energy, heat and temperature, and read a particle energy graph.",
        "Describe a process by its system and surroundings and tell if it is endothermic or exothermic.",
        "Use q = mcΔT, with the correct sign, to find heat, mass, specific heat or a final temperature.",
        "Explain why temperature stays constant during a phase change and add up all the q's on a heating or cooling curve.",
        "Explain an exothermic or endothermic reaction by bonds breaking and bonds forming, and sketch its energy diagram.",
        "Use ΔH in kJ per mole of reaction to find the energy for a given amount of reactant or product.",
        "Use a calorimeter's data to find the energy of a reaction (q of the reaction = −q of the water)."]:
        lib.FLOW.add(0.2)
        P.emit(para("•  " + t, sz=21, after=40, left=360, hanging=300))
    lib.FLOW.hard_break()
    P.emit(PB)

    # ============================================================ T.1
    P.topic("T.1", "Energy, Heat and Temperature",
            "Where is the energy? • stored vs moving • heat vs temperature • the particle energy graph")
    P.box("PREDICT FIRST", [
        "Two beakers of water are both at **70 °C**. One holds 100 mL and the other holds 50 mL. Without looking anything up: "
        "which beaker has the **higher temperature**, and which has **more thermal energy**?"])
    P.ansbox(0.75, "My prediction:" + SURE, [
        "Same temperature (70 °C). The 100 mL beaker has twice as much thermal energy, because it holds twice as many particles."])
    P.box("THE HOOK", [
        "A hand warmer is a sealed pouch of iron powder, salt, water and a little carbon. Shake it and it gets hot for hours, with "
        "no flame and no battery. **Where is that energy coming from, and where was it before?** Keep your idea: we will put a "
        "number on it in T.5."])
    P.ansbox(0.6, "My idea:", ["It was stored in the chemical bonds of the iron and oxygen (chemical energy). When the iron rusts, "
                              "energy is released as heat."])
    P.sub("Key vocabulary — write each definition in your own words")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Energy", [Hint("The ability to do what? Name two forms."),
                    A("The ability to do work or cause change. Kinetic (motion) and potential (stored), e.g. chemical.")],
         A("a moving ball; gasoline")],
        ["Temperature", [Hint("What do the particles do? Is it a total or an average?"),
                         A("A measure of the average kinetic energy of the particles (how fast they move on average).")],
         A("hot tea vs iced tea")],
        ["Heat (q)", [Hint("Is heat something a substance has, or something that moves?"),
                      A("Energy that moves from a hotter object to a colder one because of the temperature difference.")],
         A("hand → ice cube")]], [0.85, 0.85, 0.85], term_col=True)
    P.sub("Reading the energy graph")
    P.note("Particles in a liquid do not all move at the same speed. The graph counts how many particles have each energy. "
           "The **dotted line** marks the average.", 21)
    P.figure(F_CURVES, 6.9, "Graph A compares different amounts at one temperature. Graph B compares one amount at different temperatures.")
    P.q(1, "In graph A, both curves have the same shape and the same dotted line. What does that tell you about the "
           "temperature of the two beakers? Why is the 100 mL curve twice as tall?")
    P.ansbox(0.75, ans=["Same temperature, because the average energy (dotted line) is the same. The 100 mL beaker has twice as "
                        "many particles, so every part of its curve is twice as tall; it holds twice the total thermal energy."])
    P.q(2, "In graph B, what changed when the water went from 0 °C to 100 °C? Describe the curve and the dotted line.")
    P.ansbox(0.75, ans=["The whole curve spread out and shifted right and the average moved right: more particles have high "
                        "energy and the average kinetic energy is larger. A higher temperature means a higher average."])
    P.q(3, "A cup of 90 °C tea sits in a 20 °C room. Using the words particles, energy, heat and temperature, "
           "describe what happens to the particles of the tea and the air.")
    P.ansbox(1.0, ans=["Fast-moving tea particles collide with slower particles of the cup and air and pass energy to them. "
                       "Heat flows from the tea to the cooler surroundings; the tea's temperature (average kinetic energy) falls "
                       "until it matches the room."])
    P.q(4, "The coldest possible temperature is 0 K (absolute zero). Describe the motion of the particles at 0 K and "
           "explain why nothing can be colder.")
    P.ansbox(0.75, ans=["The particles have the least possible motion (almost no kinetic energy). Temperature measures average "
                        "kinetic energy, and you cannot have less than none, so there is no colder temperature."])
    P.box("TEACHER NOTE — T.1", [
        "Demo: open a hand warmer and weigh it (about 40 g; iron is roughly 40–60 percent), and weigh a second one before opening.",
        "Misconception: “the bigger beaker is hotter”. Return to graph A: same temperature, twice the energy. "
        "Average kinetic energy is proportional to the **Kelvin** temperature; no equation is given."], kind="teacher")
    recall(P, "Cover the page. In one sentence each, tell a partner: what is the difference between heat and temperature? "
              "Why does 100 mL at 70 °C hold more energy than 50 mL at 70 °C?")

    # ============================================================ T.2
    lib.FLOW.hard_break()
    P.emit(PB)
    P.topic("T.2", "System, Surroundings, Endothermic and Exothermic",
            "which way does the energy flow? • the system • the surroundings • energy is conserved")
    P.box("BIG IDEA", [
        "To follow the flow of energy we draw a line around the part we care about. The **system** is what we are studying; the "
        "**surroundings** are everything else. Energy that leaves the system enters the surroundings: the total never changes. "
        "**Endothermic:** the system **absorbs** energy (surroundings get colder). **Exothermic:** the system **releases** "
        "energy (surroundings get warmer)."])
    P.sub("Key vocabulary — write each definition in your own words")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["System", [Hint("What do you choose to study?"), A("The part of the universe we focus on (the particles that react or change).")],
         A("the ice cube")],
        ["Surroundings", [Hint("What is it, and how can you tell its energy changed?"),
                          A("Everything outside the system. When the system gains energy the surroundings lose it, and the reverse.")],
         A("your hand and the air")],
        ["Endothermic", [Hint("Which way does the heat go? How does it feel?"),
                         A("Energy flows into the system. The surroundings get colder (feels cold).")], A("ice melting")],
        ["Exothermic", [Hint("Which way does the heat go? How does it feel?"),
                        A("Energy flows out of the system. The surroundings get warmer (feels hot).")], A("a candle burning")]],
            [0.8, 0.8, 0.7, 0.7], term_col=True)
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
    P.q(2, "Your friend says “the ice cube is giving off cold to your hand.” Rewrite the sentence correctly in terms of the flow of energy.")
    P.ansbox(0.7, ans=["There is no flow of cold. Energy (heat) flows from your warmer hand into the colder ice, so your hand loses energy."])
    P.box("TEACHER NOTE — T.2", [
        "Row 3 and 8: “feels cold” means the **surroundings** lost energy. Students often call the system “hot” or “cold” instead of "
        "saying the direction. Insist on “energy flows from ___ to ___”. The system you pick changes the sign, so say it aloud every time."],
          kind="teacher")
    recall(P, "Cover the page. Say what “system” and “surroundings” mean, then give one endothermic and one exothermic example "
              "and say which way the energy goes in each.")

    # ============================================================ T.3
    P.topic("T.3", "Specific Heat",
            "how much energy moves when a substance warms • q = mcΔT • why water takes so long to heat")
    P.box("PREDICT FIRST", [
        "You give **the same amount of energy** to a 100 g piece of lead and a 100 g piece of aluminum, both at room temperature. "
        "Which gets hotter? Why?"])
    P.ansbox(0.6, "My prediction:" + SURE, ["The lead. It takes less energy to warm lead (lower specific heat), so the same energy gives lead a bigger temperature change."])
    P.box("BIG IDEA", [
        "The energy needed to change a temperature depends on **how much** (mass), **what it is** (specific heat) and **how far** "
        "the temperature moves (ΔT). **Specific heat (c)** is the energy needed to raise 1 g of a substance by 1 °C.",
        "**q = m · c · ΔT**      q = heat (J)    m = mass (g)    c = specific heat (J/g·°C)    ΔT = T final − T initial (°C)",
        "Sign: **q is + when the substance absorbs energy** (it warms) and **− when it releases energy** (it cools). "
        "If you get ΔT as final − initial, the sign takes care of itself."])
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
    P.q(8, "Water has one of the highest specific heats of any common substance (4.18 J/g·°C). Give one everyday consequence "
           "(a beach, a pot on a stove, a radiator...) and explain it with q = mcΔT.")
    P.ansbox(0.75, ans=["Example: at the beach the sand burns your feet but the water is cool. Sand has a much lower c, so the same sunlight "
                        "gives it a larger ΔT; water needs much more energy for the same temperature change."])
    P.box("TEACHER NOTE — T.3", [
        "Likely errors: ΔT subtracted backwards (sign); mixing J and kJ; using Kelvin is fine (ΔT is the same). "
        "Corrected homework items: #5 (4580 J, was 1080), #6 (55 g, was 55 kg), #7 (0.80, was 800). Sig figs of the answers follow the data."],
          kind="teacher")
    recall(P, "Cover the page. Write q = mcΔT from memory, say what each letter means and its unit, and say what a negative q means.")

    # ============================================================ T.4
    P.topic("T.4", "Heating and Cooling Curves",
            "temperature stops rising at a phase change • the five q's • fusion and vaporization")
    P.box("PREDICT FIRST", [
        "You heat a pot of ice water with a steady flame while a thermometer records the temperature. The temperature rises, "
        "then **stops at 0 °C for a long time** even though you keep heating, then rises again. Where is the energy going while "
        "the temperature is not changing?"])
    P.ansbox(0.65, "My prediction:" + SURE, ["The energy is being used to melt the ice (change how the particles are arranged), not to make the particles move faster."])
    P.box("BIG IDEA", [
        "Energy has two jobs. **On a slope** the energy speeds the particles up, so the temperature rises: **q = m c ΔT.** "
        "**On a flat part (a plateau)** the energy changes how the particles are arranged: they loosen from a solid into a liquid "
        "(melting) or move completely apart (boiling). The average speed does not change, so the temperature stays constant: "
        "**q = n ΔH** (n = moles, ΔH = energy per mole)."])
    P.box("CONSTANTS FOR WATER", [
        "c(ice) = 2.09 J/g·°C     c(liquid) = 4.18 J/g·°C     c(steam) = 2.03 J/g·°C     molar mass = 18.02 g/mol",
        "Enthalpy of fusion (melting or freezing): **6.01 kJ/mol**      Enthalpy of vaporization (boiling or condensing): **40.7 kJ/mol**"])
    P.sub("Key vocabulary — write each definition in your own words")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Enthalpy of fusion (ΔH fus)", [Hint("What does it measure? What units?"),
                                         A("Energy needed to melt 1 mole of a solid at its melting point (released when it freezes).")],
         A("6.01 kJ/mol for ice")],
        ["Enthalpy of vaporization (ΔH vap)", [Hint("What does it measure? Which is bigger, fusion or vaporization?"),
                                               A("Energy needed to boil 1 mole of a liquid at its boiling point (released when it condenses).")],
         A("40.7 kJ/mol for water")]], [0.85, 0.85], term_col=True)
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
    P.q(1, "Boiling water takes about seven times as much energy per mole as melting ice (40.7 vs 6.01 kJ/mol). Suggest why, "
           "using what the particles do in each change.")
    P.ansbox(0.75, ans=["Melting only loosens the particles so they can slide past each other, but they stay together. Boiling pulls "
                        "them completely apart, which takes much more energy."])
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
    P.box("TEACHER NOTE — T.4", [
        "Students have not met IMFs or gases: keep plateau explanations to “energy changes the arrangement, not the speed”. "
        "Common error: using q = mcΔT across a plateau (ΔT = 0 gives 0 J). Ask “what is ΔT on the plateau?” "
        "Corrected: 6.6 had fusion = 2260 J/g (that is the vaporization value in J/g); here 6.01 kJ/mol and 40.7 kJ/mol. "
        "In J/g: fusion ≈ 334, vaporization ≈ 2260; a class that prefers J/g can use those with mass instead of moles."],
          kind="teacher")
    recall(P, "Cover the page. Sketch a heating curve for water, number the five q's, and for each say which equation you use and why.")

    # ============================================================ T.5
    P.topic("T.5", "Bonds and Thermochemical Equations",
            "bonds breaking and forming • ΔH per mole of reaction • energy diagrams")
    P.box("BIG IDEA", [
        "In a chemical reaction the atoms are rearranged: **bonds in the reactants break** (this takes energy: endothermic) and "
        "**new bonds form** in the products (this releases energy: exothermic). If forming the new bonds releases more energy than "
        "was needed to break the old ones, the reaction is **exothermic** and **ΔH is negative**. If breaking costs more than forming "
        "gives back, it is **endothermic** and **ΔH is positive**."])
    P.figure(F_BONDS, 6.9, "Methane burning, CH₄ + 2 O₂ → CO₂ + 2 H₂O. Every line is one bond.")
    P.table([3400, 3200, 3480], ["", "Bonds in the reactants", "Bonds in the products"], [
        ["Which bonds, and how many?", A("4 C–H and 2 O=O: 6 bonds"), A("2 C=O and 4 O–H: 6 bonds")],
        ["Breaking or forming? Energy absorbed or released?", A("broken; energy absorbed"), A("formed; energy released")]], 0.6)
    P.q(1, "The picture shows six bonds broken and six formed, yet burning methane is strongly exothermic. What must be true "
           "about the bonds in the products compared to the bonds in the reactants?")
    P.ansbox(0.7, ans=["The new bonds (C=O and O–H) are stronger overall, so forming them releases more energy than was absorbed "
                       "breaking the C–H and O=O bonds. The leftover energy is released as heat."])
    P.sub("Key vocabulary — write each definition in your own words")
    P.table([2088, 4824, 3168], ["Term", "Definition (your words)", "Example / sketch"], [
        ["Enthalpy of reaction (ΔH)", [Hint("What does the sign tell you?"),
                                       A("The heat absorbed or released by a reaction (at constant pressure). Negative = exothermic, positive = endothermic.")],
         A("ΔH = −2043 kJ/mol rxn")],
        ["mol rxn", [Hint("What does “1 mol rxn” count?"),
                     A("One time the reaction as written, with the coefficients as the number of moles.")],
         A("C₃H₈ + 5 O₂ → ... is 1 mol rxn")],
        ["Activation energy (Eₐ)", [Hint("What is the hill on the energy diagram?"),
                                    A("The energy the reactants must gain to start the reaction (the top of the hill).")],
         A("match head needs a strike")]], [0.85, 0.85, 0.85], term_col=True)
    P.box("HOW TO USE ΔH", [
        "ΔH is written **per mole of reaction**: “−2043 kJ/mol rxn” means 2043 kJ are released when the reaction happens once as written. "
        "To use it: grams or liters → **moles of the substance** → **mol rxn** (divide by its coefficient) → **× ΔH = kJ.** "
        "This is the mole map with one more road."])
    worked(P, "Back to the hand warmer: iron rusts in the pouch,  4 Fe + 3 O₂ → 2 Fe₂O₃   ΔH = −1648 kJ/mol rxn.  "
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
    P.box("TEACHER NOTE — T.5", [
        "Bond energies are not needed numerically: only the idea that breaking costs and forming pays back. "
        "Corrected: 6.4 #3 now C₆H₁₂O₆. Interleaving: parts b, c, e, f use the mole map from the moles unit. "
        "Propane's ΔH is for H₂O(g), as given."], kind="teacher")
    recall(P, "Cover the page. Say why burning is exothermic in terms of bonds, and say what “mol rxn” means.")

    # ============================================================ T.6
    P.topic("T.6", "Calorimetry",
            "measuring a reaction's energy with water • q(reaction) = −q(water)")
    P.box("PREDICT FIRST", [
        "You cannot put a thermometer on a bond. Suggest a way to measure how much energy a reaction releases, using only a "
        "container, water and a thermometer."])
    P.ansbox(0.65, "My prediction:" + SURE, ["Run the reaction so the energy goes into a known mass of water and measure how much the water's temperature rises."])
    P.box("BIG IDEA", [
        "A **calorimeter** traps a reaction's energy in water. If **no energy is lost** to the air, "
        "**q(reaction) = −q(water)**: what the reaction releases, the water absorbs (and the reverse). Then:",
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
        "In class you will dissolve calcium chloride and ammonium nitrate in water inside a foam-cup calorimeter. "
        "**Predict:** one cup feels hot and one feels cold. Which is which? Is each dissolving process endothermic or exothermic, "
        "and what is the system?"])
    P.ansbox(0.8, "My prediction:" + SURE, ["CaCl₂ gets hot (exothermic: energy leaves the system into the water); NH₄NO₃ gets cold "
                                          "(endothermic: it absorbs energy from the water). The system is the salt dissolving; the water is the surroundings."])
    P.box("TEACHER NOTE — T.6", [
        "Corrected: 6.5 #2 used −46.0 kJ/mol rxn; with N₂ + 3 H₂ → 2 NH₃ the value is −92.0. Part b rounds to 98 °C (the 5.0 g sets 2 sf); "
        "the unrounded 97.6 °C is below 100 °C, so the water does not boil. The lab handout has the full procedure and a computed sample key."],
          kind="teacher")
    recall(P, "Cover the page. Say the three calorimetry steps in order and say why q(reaction) has the opposite sign of q(water).")

    # ============================================================ Extra practice
    lib.FLOW.hard_break()
    P.emit(PB)
    P.topic("EXTRA", "Extra Practice", "mixed: the problem type is not named, so choose the method yourself")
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
    P.q(5, "Return to the hand warmer from T.1. In your own words, explain where its energy came from and where it went, "
           "using the words bonds, exothermic, system and surroundings.")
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
