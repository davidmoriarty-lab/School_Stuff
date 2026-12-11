"""Figures and problem plans for the two substitution/elimination tests (a practice test, prefix 'pt', and a parallel test, prefix 'tt').

Both tests have the same shape (Part I multiple choice, II predict the products, III reagents and synthesis, IV mechanisms,
V short answer) with different problems.  Reaction schemes are drawn small, leave room to draw the answer to the right of the
arrow, and are registered with ws_figs.EXP so verify_structures.py can check every drawn molecule with RDKit.
Pictures go to ../img/tests/.   Rate laws and solvent effects are deliberately not tested.
"""
import os, random
from PIL import Image
import ws_figs as W
from ws_figs import MI, ARR, LBL, halide, M, add_h, find, ethoxide, tbu_oh, render, qa, prompt, mech_sn2, mech_e2, nextnum
from skel import chain, ring, Mol
import mech

HERE = os.path.dirname(os.path.abspath(__file__))
TEST_IMG = os.path.join(HERE, "..", "img", "tests")
os.makedirs(TEST_IMG, exist_ok=True)
SCALE = 0.30


def check_stereo_claims():
    """The three stereochemical statements used in the multiple-choice keys, checked with RDKit (inversion flips the tag)."""
    from rdkit import Chem
    from rdkit.Chem import rdCIPLabeler

    def lab(smi):
        m = Chem.MolFromSmiles(smi)
        rdCIPLabeler.AssignCIPLabels(m)
        return [a.GetProp("_CIPCode") for a in m.GetAtoms() if a.HasProp("_CIPCode")]
    flip = lambda s: s.replace("[C@H]", "@@@").replace("[C@@H]", "[C@H]").replace("@@@", "[C@@H]")
    # (R)-2-bromobutane + CN- -> (S)-2-methylbutanenitrile
    r_br = [s for s in ("CC[C@H](C)Br", "CC[C@@H](C)Br") if lab(s) == ["R"]][0]
    prod = flip(r_br.replace("Br", "C#N"))
    assert lab(prod) == ["S"], prod
    # (S)-2-bromopentane + SH- -> (R)-pentane-2-thiol
    s_br = [s for s in ("CCC[C@H](C)Br", "CCC[C@@H](C)Br") if lab(s) == ["S"]][0]
    prod2 = flip(s_br.replace("Br", "S"))
    assert lab(prod2) == ["R"], prod2


def _schedule(seed):
    rnd = random.Random(seed)
    sched = list("ABCD" * 3)
    while True:
        rnd.shuffle(sched)
        s = sched[:10]
        if all(not (s[i] == s[i + 1] == s[i + 2]) for i in range(8)) and max(s.count(c) for c in "ABCD") <= 3:
            return ["ABCD".index(c) for c in s]


def mc_image(name, correct, wrong, pos):
    """A 2 x 2 picture of four drawn answer choices A-D (correct = (mol, smiles); wrong = three of them)."""
    opts = list(wrong)
    opts.insert(pos, correct)
    parts = []
    for k, rows in enumerate(((0, 1), (2, 3))):
        items = []
        for r in rows:
            if items:
                items.append(("gap", 1.2))
            items.append(("lbl", "ABCD"[r] + "."))
            items.append(MI(*opts[r]))
        render("%s_%d" % (name, k), items, scale=SCALE)
        parts.append("%s_%d" % (name, k))
    p0, p1 = [os.path.join(W.WS_IMG, n + ".png") for n in parts]
    if os.path.exists(p0) and os.path.exists(p1):
        a, b = Image.open(p0), Image.open(p1)
        w = max(a.width, b.width)
        out = Image.new("RGB", (w, a.height + b.height), "white")
        out.paste(a, (0, 0)); out.paste(b, (0, a.height))
        out.save(os.path.join(W.WS_IMG, name + ".png"))


class Plan:
    def __init__(self):
        self.mc, self.p2, self.p3, self.p4, self.p5 = [], [], [], [], []


# ------------------------------------------------------------------ shared molecule builders
tbr = lambda: chain(4, subs={1: [("Br", "plain"), M()]})                 # 2-bromo-2-methylbutane
zait4 = lambda: chain(4, double=[(1, 2)], subs={1: [M()]})              # 2-methylbut-2-ene
hof4 = lambda: chain(4, double=[(0, 1)], subs={1: [M()]})               # 2-methylbut-1-ene
pbr = lambda: chain(5, subs={1: [("Br", "plain"), M()]})                # 2-bromo-2-methylpentane
pz = lambda: chain(5, double=[(1, 2)], subs={1: [M()]})                 # 2-methylpent-2-ene
ph = lambda: chain(5, double=[(0, 1)], subs={1: [M()]})                 # 2-methylpent-1-ene
r6br = lambda: ring(6, subs={0: [("Br", "plain"), M()]})                # 1-bromo-1-methylcyclohexane
r6z = lambda: ring(6, subs={0: [M()]}, double=[(0, 1)])                 # 1-methylcyclohexene
r6h = lambda: ring(6, subs={0: [("", "double")]})                       # methylenecyclohexane
r5br = lambda: ring(5, subs={0: [("Br", "plain"), M()]})
r5z = lambda: ring(5, subs={0: [M()]}, double=[(0, 1)])
r5h = lambda: ring(5, subs={0: [("", "double")]})


def hint(text, pts):
    return text


# ------------------------------------------------------------------ the practice test (prefix 'pt')
def ether_item(pl, key, k, ring_name):
    """The ether-synthesis question: a ring ether (cycloalkyl methyl ether).  Students find both ways to break the C-O bond (an alkoxide
    plus an alkyl halide) and choose the pair that works."""
    n = nextnum(key)
    smi = "COC1" + "C" * (k - 1) + "1"
    render("q_" + key, [LBL(n), MI(ring(k, subs={0: [("OCH3", "plain")]}), smi)], scale=0.34)
    mei = Mol(); a = mei.add(0, 0, "CH3"); b = mei.add(1.0, 0, "I"); mei.bond(a, b)                  # CH3-I
    alk = ring(k, subs={0: [("O", "plain")]}); alk.charge[find(alk, "O")] = -1                 # cycloalkoxide
    meo = Mol(); a = meo.add(0, 0, "CH3"); b = meo.add(1.0, 0, "O", -1); meo.bond(a, b)               # CH3-O(-)
    brr = ring(k, subs={0: [("Br", "plain")]})                                                 # bromocycloalkane
    ring_smi = "C1" + "C" * (k - 1) + "1"
    render("a_" + key, [LBL(n), ("gap", 0.5), "Way 1:", ("gap", 0.4), MI(mei, "CI"), "+", MI(alk, "[O-]" + ring_smi), ("gap", 1.4), "Way 2:", ("gap", 0.2), MI(brr, "BrC" + ring_smi[1:]), "+", MI(meo, "C[O-]")], scale=0.30)
    pl.p3.append(dict(key=key, text=True, pts=4,
                      hint="An ether can be made from an alkoxide (R–O⁻) and an alkyl halide (R–X). The C–O bond of the ether below can be broken in two different ways.",
                      steps=["Way 1: draw an alkyl halide and an alkoxide that could react to make this ether.",
                             "Way 2: draw the other alkyl halide and alkoxide pair that could make it.",
                             "Circle the pair that gives mostly the ether. In one sentence, explain why the other pair does not."],
                      why="Way 1 works: CH₃I and %s. The alkoxide attacks the unhindered methyl carbon (SN2), so the ether forms. "
                          "Way 2 (bromo%s and NaOCH₃) fails: the halide is secondary and methoxide is a strong base, so E2 gives cyclo%s instead."
                          % ({5: "sodium cyclopentoxide", 6: "sodium cyclohexoxide"}[k], ring_name, {5: "pentene", 6: "hexene"}[k])))


def build_practice():
    pl = Plan()
    sched = _schedule(11)
    W.COUNT["pt"] = 10
    # ---------------- Part I: multiple choice (10 questions, 2 pts each)
    mc = [
        dict(stem="Which reagent would most likely give an SN2 product when it reacts with 1-bromobutane?",
             right="NaCN", wrong=["t-BuOK", "H₂O", "conc. H₂SO₄"], why="Cyanide is a strong nucleophile and a weak base, so a primary halide gives the SN2 product."),
        dict(stem="Which alkyl halide cannot react by an SN2 reaction?",
             right="2-bromo-2-methylpropane", wrong=["bromomethane", "1-bromopropane", "2-bromopropane"],
             why="A tertiary carbon is too crowded for backside attack."),
        dict(stem="Which base gives mostly the Hofmann (less substituted) alkene from 2-bromo-2-methylbutane?",
             right="t-BuOK", wrong=["NaOH", "NaOCH₃", "NaOCH₂CH₃"], why="Only t-BuOK is bulky; the small bases give the Zaitsev product."),
        dict(stem="Which carbocation is the most stable?",
             right="a tertiary carbocation", wrong=["a secondary carbocation", "a primary carbocation", "a methyl carbocation"],
             why="More alkyl groups stabilize the positive charge: 3° > 2° > 1° > methyl."),
        dict(stem="Which conditions are most likely to give SN1 and E1 products?",
             right="a tertiary alkyl halide heated in ethanol", wrong=["a primary alkyl halide with NaCN", "a secondary alkyl halide with t-BuOK", "a primary alkyl halide with t-BuOK"],
             why="Unimolecular reactions need a tertiary substrate and a weak nucleophile/base (the alcohol solvent)."),
        dict(stem="(R)-2-Bromobutane reacts with NaCN by an SN2 reaction. What is the major product?",
             right="(S)-2-methylbutanenitrile", wrong=["(R)-2-methylbutanenitrile", "a racemic mixture of 2-methylbutanenitrile", "1-butene"],
             why="SN2 inverts the stereocenter, and CN and Br both rank first in priority, so R becomes S."),
        dict(stem="Which reagent converts 2-methyl-2-propanol (tert-butyl alcohol) into 2-methylpropene?",
             right="conc. H₂SO₄, heat", wrong=["NaOH", "HBr", "NaCl"], why="Acid protonates the OH, water leaves and a proton is lost (E1): dehydration."),
        dict(stem="What is the major product when 2-bromo-2-methylbutane reacts with t-BuOK?",
             right=(hof4(), "C=C(C)CC"), wrong=[(zait4(), "CC=C(C)C"), (chain(4, subs={1: [("OH", "plain"), M()]}), "CCC(C)(C)O"),
                                                      (chain(4, subs={1: [("OCH3", "plain"), M()]}), "CCC(C)(C)OC")],
             why="A bulky base removes the more accessible H (from the CH₃): the Hofmann alkene, 2-methyl-1-butene.", drawn=True),
        dict(stem="What is the major product when 1-bromopentane reacts with NaOCH₃?",
             right=(halide(5, "OCH3"), "CCCCCOC"), wrong=[(chain(5, double=[(0, 1)]), "C=CCCC"), (halide(5, "OH"), "CCCCCO"), (chain(5, double=[(1, 2)]), "CC=CCC")],
             why="A primary halide with an unhindered nucleophile gives mainly SN2: 1-methoxypentane.", drawn=True),
        dict(stem="(S)-3-Bromo-3-methylhexane is warmed in water. What is the substitution product?",
             right="a nearly racemic mixture of the two enantiomers of the alcohol", wrong=["only the (R) alcohol", "only the (S) alcohol", "the (R) alcohol with inversion"],
             why="SN1: the planar carbocation is attacked from either face."),
    ]
    _finish_mc(pl, mc, sched, "pt")
    # ---------------- Part II: predict the products (draw to the right of the arrow)
    s = SCALE
    def p2(key, sm, rg, prods, h, pts, why):
        qa(key, sm, rg, prods, scale=s)
        pl.p2.append(dict(key=key, hint=hint(h, pts), why=why, pts=pts))
    p2("pt_sn2_cn", [MI(halide(5, "Br"), "CCCCCBr")], ("NaCN", ""), [MI(halide(5, "CN"), "CCCCCC#N")],
       "Draw the major product.", 3, "SN2: a primary halide with cyanide gives hexanenitrile.")
    p2("pt_sn2_st", [MI(chain(6, subs={1: [("Cl", "wedge")]}), "CCCCC(C)Cl", ["S"])], ("NaI", ""),
       [MI(chain(6, subs={1: [("I", "dash")]}), "CCCCC(C)I", ["R"])],
       "Draw the major product. Show the stereochemistry.", 4, "SN2 inverts the stereocenter: the wedge Cl becomes a dashed I ((S)-2-chlorohexane gives (R)-2-iodohexane).")
    p2("pt_sn2_or", [MI(halide(4, "Br"), "CCCCBr")], ("NaOCH3", ""), [MI(halide(4, "OCH3"), "CCCCOC")],
       "Draw the major product.", 3, "SN2: 1-methoxybutane (E2 is only a minor pathway).")
    p2("pt_e2_s", [MI(chain(6, subs={1: [("Br", "plain"), M()]}), "CC(C)(Br)CCCC")], ("NaOCH2CH3", ""),
       [MI(chain(6, double=[(1, 2)], subs={1: [M()]}), "CC(C)=CCCC"), "+", MI(chain(6, double=[(0, 1)], subs={1: [M()]}), "C=C(C)CCCC")],
       "Draw all of the organic products that form. Circle the major product.", 5,
       "E2: the small base gives the Zaitsev product 2-methyl-2-hexene (major, more substituted) and a little Hofmann product 2-methyl-1-hexene.")
    p2("pt_e2_b", [MI(r5br(), "CC1(Br)CCCC1")], ("t-BuOK", ""),
       [MI(r5h(), "C=C1CCCC1"), "+", MI(r5z(), "CC1=CCCC1")],
       "Draw all of the organic products that form. Circle the major product.", 5,
       "E2: the bulky base removes the more accessible H from the CH₃, so the Hofmann product, methylenecyclopentane, is major; 1-methylcyclopentene (Zaitsev) is minor.")
    p2("pt_e2_p", [MI(halide(6, "Br"), "CCCCCCBr")], ("t-BuOK", ""), [MI(chain(6, double=[(0, 1)]), "C=CCCCC")],
       "Draw the major product.", 3, "E2: the bulky base is a poor nucleophile, so the primary halide eliminates to 1-hexene.")
    p2("pt_sn1", [MI(r6br(), "CC1(Br)CCCCC1")], ("CH3OH", "heat"),
       [MI(ring(6, subs={0: [("OCH3", "plain"), M()]}), "COC1(C)CCCCC1"), "+", MI(r6z(), "CC1=CCCCC1"), "+", MI(r6h(), "C=C1CCCCC1")],
       "Draw all of the organic products that form. If more than one alkene forms, circle the major alkene.", 6,
       "SN1: 1-methoxy-1-methylcyclohexane. E1: 1-methylcyclohexene (Zaitsev, major) and methylenecyclohexane (minor).")
    p2("pt_rear", [MI(chain(4, subs={1: [("Br", "plain")], 2: [M(), M()]}), "CC(Br)C(C)(C)C")], ("CH3CH2OH", "heat"),
       [MI(chain(4, subs={1: [("OEt", "plain"), M()], 2: [M()]}), "CCOC(C)(C)C(C)C"), "+", MI(chain(4, double=[(1, 2)], subs={1: [M()], 2: [M()]}), "CC(C)=C(C)C"), "+",
        MI(chain(4, double=[(0, 1)], subs={1: [M()], 2: [M()]}), "C=C(C)C(C)C")],
       "Draw all of the organic products that form. If more than one alkene forms, circle the major alkene.", 6,
       "A methyl shift turns the secondary carbocation into a tertiary one. SN1: 2-ethoxy-2,3-dimethylbutane. E1: 2,3-dimethyl-2-butene (tetrasubstituted, major) and 2,3-dimethyl-1-butene.")
    # ---------------- Part III: reagents and synthesis
    def p3(key, sm, rg, prods, h, pts, why, ask="reagent"):
        qa(key, sm, rg, prods, ask=ask, scale=s)
        pl.p3.append(dict(key=key, hint=hint(h, pts), why=why, pts=pts))
    p3("pt_r1", [MI(halide(4, "Br"), "CCCCBr")], ("t-BuOK", ""), [MI(chain(4, double=[(0, 1)]), "C=CCC")],
       "Write the reagent on the arrow.", 3, "t-BuOK: a strong, bulky base gives elimination (1-butene), not substitution.")
    p3("pt_r2", [MI(pbr(), "CC(C)(Br)CCC")], ("NaOCH3", ""), [MI(pz(), "CC(C)=CCC")],
       "Write a reagent that gives the more substituted alkene (Zaitsev).", 3, "A small strong base such as NaOCH₃ or NaOCH₂CH₃ gives the Zaitsev product.")
    p3("pt_r3", [MI(halide(3, "Br"), "CCCBr")], ("NaSH", ""), [MI(halide(3, "SH"), "CCCS")],
       "Write the reagent on the arrow.", 3, "NaSH: hydrosulfide is a strong nucleophile and weak base (SN2).")
    p3("pt_r4", [MI(chain(5, subs={1: [("OH", "plain"), M()]}), "CCCC(C)(C)O")], ("conc. H2SO4", "heat"), [MI(pz(), "CC(C)=CCC")],
       "Write the reagent(s) on the arrow.", 3, "Conc. H₂SO₄ with heat dehydrates a tertiary alcohol (E1) to the Zaitsev alkene.")
    p3("pt_r5", [MI(halide(3, "OH"), "CCCO")], ("HBr", ""), [MI(halide(3, "Br"), "CCCBr")],
       "Write the reagent on the arrow.", 3, "HBr: the OH is protonated, then bromide attacks (SN2 for a primary alcohol).")
    # two-step
    n = nextnum("pt_r6")
    sm, inter, prod = MI(halide(5, "OH"), "CCCCCO"), MI(halide(5, "Br"), "CCCCCBr"), MI(chain(5, double=[(0, 1)]), "C=CCCC")
    render("q_pt_r6", [LBL(n), sm, ARR("", "", 3.0), ("gap", 3.8), ARR("", "", 3.0), MI(chain(5, double=[(0, 1)]), "C=CCCC")], scale=s)
    render("a_pt_r6", [LBL(n), MI(halide(5, "OH"), "CCCCCO"), ARR("HBr"), inter, ARR("t-BuOK"), MI(chain(5, double=[(0, 1)]), "C=CCCC")], scale=s)
    pl.p3.append(dict(key="pt_r6", hint=hint("Two steps. Write the reagent on each arrow and draw the intermediate.", 5),
                      why="Step 1: HBr gives 1-bromopentane (SN2). Step 2: t-BuOK gives 1-pentene (E2).", pts=5))
    ether_item(pl, "pt_r7", 6, "cyclohexane")
    # ---------------- Part IV: mechanisms
    sub = chain(6, subs={1: [("Br", "plain"), M()]})
    hh = add_h(sub, 2, 90)
    zalk = chain(6, double=[(1, 2)], subs={1: [M()]})
    prompt("pt_m1", [MI(chain(6, subs={1: [("Br", "plain"), M()]}), "CC(C)(Br)CCCC")], ("NaOCH2CH3", ""), [MI(chain(6, double=[(1, 2)], subs={1: [M()]}), "CC(C)=CCCC")], scale=0.32)
    mech_e2("pt_m1", sub, hh, 2, 1, find(sub, "Br"), ethoxide(), 2, zalk, mech.ethanol())
    pl.p4.append(dict(key="pt_m1", hint=hint("Draw the mechanism for this reaction with curved arrows. Show every bond that breaks and every bond that forms.", 5), pts=5,
                      why="The ethoxide removes the H on C3 while the C–Br bond breaks, in one step."))
    sub2 = halide(4, "Br")
    prompt("pt_m2", [MI(halide(4, "Br"), "CCCCBr")], ("NaSH", ""), [MI(halide(4, "SH"), "CCCCS")], scale=0.32)
    mech_sn2("pt_m2", sub2, 3, 4, "HS", -1, halide(4, "SH"), "Br")
    pl.p4.append(dict(key="pt_m2", hint=hint("Draw the mechanism for this reaction with curved arrows. Show every bond that breaks and every bond that forms.", 5), pts=5,
                      why="One concerted step: HS⁻ attacks the carbon from the side opposite Br while Br⁻ leaves."))
    # ---------------- Part V
    pl.p5.append(dict(num=W.COUNT["pt"] + 1, text="Explain in one or two sentences why t-BuOK gives mostly the Hofmann product, while NaOCH₂CH₃ gives mostly the Zaitsev product.", pts=2,
                      why="t-BuOK is too bulky to reach the hydrogens on the crowded carbon, so it removes the most accessible H (giving the less substituted alkene). The small NaOCH₂CH₃ can reach either H and gives the more stable, more substituted alkene."))
    return pl


# ------------------------------------------------------------------ the parallel test (prefix 'tt')
def build_test():
    pl = Plan()
    sched = _schedule(23)
    W.COUNT["tt"] = 10
    mc = [
        dict(stem="Which reagent would most likely give an SN2 product when it reacts with bromoethane?",
             right="NaSH", wrong=["t-BuOK", "conc. H₂SO₄", "H₂O"], why="Hydrosulfide is a strong nucleophile and a weak base."),
        dict(stem="Which alkyl halide reacts by an SN2 reaction most easily?",
             right="bromomethane", wrong=["1-bromopropane", "2-bromopropane", "2-bromo-2-methylpropane"],
             why="Fewer alkyl groups on the carbon means less crowding for backside attack."),
        dict(stem="Which statement about Zaitsev and Hofmann products is correct?",
             right="The Zaitsev product is the more substituted alkene.", wrong=["The Zaitsev product is the less substituted alkene.",
                                                                                 "The Hofmann product is the major product with NaOCH₂CH₃.", "Zaitsev products form only in E1 reactions."],
             why="Zaitsev = more substituted alkene (major with a small base); Hofmann = less substituted alkene (major with a bulky base)."),
        dict(stem="Which substrate is most likely to rearrange when it forms a carbocation?",
             right=(chain(4, subs={1: [("Br", "plain")], 2: [M(), M()]}), "CC(Br)C(C)(C)C"),
             wrong=[(chain(3, subs={1: [("Br", "plain"), M()]}), "CC(C)(C)Br"), (chain(4, subs={1: [("Br", "plain")]}), "CCC(C)Br"), (halide(2, "Br"), "CCBr")],
             why="The secondary carbocation is next to a quaternary carbon, so a methyl shift gives a more stable tertiary carbocation.", drawn=True),
        dict(stem="Which halide ion is the best leaving group?",
             right="I⁻", wrong=["F⁻", "Cl⁻", "Br⁻"], why="Iodide is the largest and least basic halide, so it is the most stable ion once it leaves."),
        dict(stem="(S)-2-Bromopentane reacts with NaSH by an SN2 reaction. What is the major product?",
             right="(R)-pentane-2-thiol", wrong=["(S)-pentane-2-thiol", "a racemic mixture of pentane-2-thiol", "2-pentene"],
             why="SN2 inverts the stereocenter, and SH and Br both rank first in priority, so S becomes R."),
        dict(stem="Which reagent converts 1-butanol into 1-bromobutane?",
             right="HBr", wrong=["NaBr", "t-BuOK", "conc. H₂SO₄, heat"], why="HBr protonates the OH so that water can leave, and bromide attacks."),
        dict(stem="What is the major product when 2-bromo-2-methylpentane reacts with NaOCH₂CH₃?",
             right=(pz(), "CC(C)=CCC"), wrong=[(ph(), "C=C(C)CCC"), (chain(5, subs={1: [("OEt", "plain"), M()]}), "CCOC(C)(C)CCC"),
                                                (chain(5, subs={1: [("OH", "plain"), M()]}), "CCCC(C)(C)O")],
             why="A tertiary halide with a small strong base gives E2, and the more substituted (Zaitsev) alkene is major.", drawn=True),
        dict(stem="What is the major product when bromoethane reacts with NaCN?",
             right=(halide(2, "CN"), "CCC#N"), wrong=[(chain(2, double=[(0, 1)]), "C=C"), (halide(2, "OH"), "CCO"), (halide(2, "SH"), "CCS")],
             why="Cyanide is a strong nucleophile and a weak base: SN2 gives propanenitrile.", drawn=True),
        dict(stem="Which reagent would convert tert-butyl bromide into 2-methylpropene with no substitution product?",
             right="NaOCH₂CH₃", wrong=["H₂O", "CH₃OH", "NaSH"], why="A strong base gives E2 only; the weak nucleophile/base solvents give SN1 as well."),
    ]
    _finish_mc(pl, mc, sched, "tt")
    s = SCALE
    def p2(key, sm, rg, prods, h, pts, why):
        qa(key, sm, rg, prods, scale=s)
        pl.p2.append(dict(key=key, hint=hint(h, pts), why=why, pts=pts))
    p2("tt_sn2_sh", [MI(halide(5, "Br"), "CCCCCBr")], ("NaSH", ""), [MI(halide(5, "SH"), "CCCCCS")],
       "Draw the major product.", 3, "SN2: pentane-1-thiol.")
    p2("tt_sn2_st", [MI(chain(5, subs={1: [("Br", "dash")]}), "CCCC(C)Br", ["R"])], ("NaCN", ""),
       [MI(chain(5, subs={1: [("CN", "wedge")]}), "CCCC(C)C#N", ["S"])],
       "Draw the major product. Show the stereochemistry.", 4, "SN2 inverts the stereocenter: the dashed Br becomes a wedge CN.")
    p2("tt_sn2_or", [MI(halide(2, "I"), "CCI")], ("NaOCH3", ""), [MI(halide(2, "OCH3"), "CCOC")],
       "Draw the major product.", 3, "SN2: ethyl methyl ether.")
    p2("tt_e2_s", [MI(r6br(), "CC1(Br)CCCCC1")], ("NaOCH2CH3", ""),
       [MI(r6z(), "CC1=CCCCC1"), "+", MI(r6h(), "C=C1CCCCC1")],
       "Draw all of the organic products that form. Circle the major product.", 5,
       "E2: the small base gives the Zaitsev product, 1-methylcyclohexene (major), and a little methylenecyclohexane (Hofmann).")
    p2("tt_e2_b", [MI(pbr(), "CC(C)(Br)CCC")], ("t-BuOK", ""),
       [MI(ph(), "C=C(C)CCC"), "+", MI(pz(), "CC(C)=CCC")],
       "Draw all of the organic products that form. Circle the major product.", 5,
       "E2: the bulky base removes the more accessible H from the CH₃: the Hofmann product 2-methyl-1-pentene is major; 2-methyl-2-pentene (Zaitsev) is minor.")
    p2("tt_e2_p", [MI(halide(5, "Br"), "CCCCCBr")], ("t-BuOK", ""), [MI(chain(5, double=[(0, 1)]), "C=CCCC")],
       "Draw the major product.", 3, "E2: 1-pentene.")
    p2("tt_sn1", [MI(r5br(), "CC1(Br)CCCC1")], ("CH3CH2OH", "heat"),
       [MI(ring(5, subs={0: [("OEt", "plain"), M()]}), "CCOC1(C)CCCC1"), "+", MI(r5z(), "CC1=CCCC1"), "+", MI(r5h(), "C=C1CCCC1")],
       "Draw all of the organic products that form. If more than one alkene forms, circle the major alkene.", 6,
       "SN1: 1-ethoxy-1-methylcyclopentane. E1: 1-methylcyclopentene (Zaitsev, major) and methylenecyclopentane (minor).")
    p2("tt_rear", [MI(chain(4, subs={1: [("Br", "plain")], 2: [M()]}), "CC(Br)C(C)C")], ("CH3OH", "heat"),
       [MI(chain(4, subs={1: [("OCH3", "plain"), M()]}), "COC(C)(C)CC"), "+", MI(zait4(), "CC=C(C)C"), "+", MI(hof4(), "C=C(C)CC")],
       "Draw all of the organic products that form. If more than one alkene forms, circle the major alkene.", 6,
       "A hydride shift turns the secondary carbocation into a tertiary one. SN1: 2-methoxy-2-methylbutane. E1: 2-methyl-2-butene (Zaitsev, major) and 2-methyl-1-butene.")
    def p3(key, sm, rg, prods, h, pts, why):
        qa(key, sm, rg, prods, ask="reagent", scale=s)
        pl.p3.append(dict(key=key, hint=hint(h, pts), why=why, pts=pts))
    p3("tt_r1", [MI(r5br(), "CC1(Br)CCCC1")], ("t-BuOK", ""), [MI(r5h(), "C=C1CCCC1")],
       "Write a reagent that gives the less substituted alkene (Hofmann).", 3, "t-BuOK: the bulky base gives the Hofmann product.")
    p3("tt_r2", [MI(chain(4, subs={1: [("Br", "plain"), M()], 2: [M()]}), "CC(C)(Br)C(C)C")], ("NaOCH3", ""),
       [MI(chain(4, double=[(1, 2)], subs={1: [M()], 2: [M()]}), "CC(C)=C(C)C")],
       "Write a reagent that gives the more substituted alkene (Zaitsev).", 3, "A small strong base such as NaOCH₃ or NaOCH₂CH₃ gives the tetrasubstituted Zaitsev alkene.")
    p3("tt_r3", [MI(halide(4, "Br"), "CCCCBr")], ("NaI", ""), [MI(halide(4, "I"), "CCCCI")],
       "Write the reagent on the arrow.", 3, "NaI: iodide is an excellent nucleophile (SN2).")
    p3("tt_r4", [MI(ring(6, subs={0: [("OH", "plain"), M()]}), "CC1(O)CCCCC1")], ("conc. H2SO4", "heat"), [MI(r6z(), "CC1=CCCCC1")],
       "Write the reagent(s) on the arrow.", 3, "Conc. H₂SO₄ with heat dehydrates a tertiary alcohol (E1) to the Zaitsev alkene.")
    p3("tt_r5", [MI(halide(5, "OH"), "CCCCCO")], ("HBr", ""), [MI(halide(5, "Br"), "CCCCCBr")],
       "Write the reagent on the arrow.", 3, "HBr: protonation of the OH, then SN2 by bromide.")
    n = nextnum("tt_r6")
    sm = MI(chain(5, subs={1: [("OH", "plain"), M()]}), "CCCC(C)(C)O")
    render("q_tt_r6", [LBL(n), sm, ARR("", "", 3.0), ("gap", 3.8), ARR("", "", 3.0), MI(ph(), "C=C(C)CCC")], scale=s)
    render("a_tt_r6", [LBL(n), MI(chain(5, subs={1: [("OH", "plain"), M()]}), "CCCC(C)(C)O"), ARR("HBr"), MI(pbr(), "CC(C)(Br)CCC"), ARR("t-BuOK"), MI(ph(), "C=C(C)CCC")], scale=s)
    pl.p3.append(dict(key="tt_r6", hint=hint("Two steps. Write the reagent on each arrow and draw the intermediate.", 5),
                      why="Step 1: HBr gives the tertiary bromide (SN1). Step 2: t-BuOK gives the Hofmann alkene (E2).", pts=5))
    ether_item(pl, "tt_r7", 5, "cyclopentane")
    sub = ring(6, subs={0: [("Br", "plain"), M()]})
    hh = add_h(sub, 1, 150)
    prompt("tt_m1", [MI(r6br(), "CC1(Br)CCCCC1")], ("NaOCH2CH3", ""), [MI(r6z(), "CC1=CCCCC1")], scale=0.32)
    mech_e2("tt_m1", sub, hh, 1, 0, find(sub, "Br"), ethoxide(), 2, r6z(), mech.ethanol())
    pl.p4.append(dict(key="tt_m1", hint=hint("Draw the mechanism for this reaction with curved arrows. Show every bond that breaks and every bond that forms.", 5), pts=5,
                      why="The ethoxide removes an H from the ring carbon next to the C–Br carbon while Br⁻ leaves, forming the more substituted alkene."))
    sub2 = halide(4, "Cl")
    prompt("tt_m2", [MI(halide(4, "Cl"), "CCCCCl")], ("NaCN", ""), [MI(halide(4, "CN"), "CCCCC#N")], scale=0.32)
    mech_sn2("tt_m2", sub2, 3, 4, "CN", -1, halide(4, "CN"), "Cl")
    pl.p4.append(dict(key="tt_m2", hint=hint("Draw the mechanism for this reaction with curved arrows. Show every bond that breaks and every bond that forms.", 5), pts=5,
                      why="One concerted step: cyanide attacks the carbon from the side opposite Cl while Cl⁻ leaves."))
    pl.p5.append(dict(num=W.COUNT["tt"] + 1, text="Explain in one or two sentences why a tertiary alkyl halide does not react by an SN2 reaction.", pts=2,
                      why="Three alkyl groups crowd the carbon bonded to the halogen, so the nucleophile cannot reach the back side of that carbon."))
    return pl


def _finish_mc(pl, mc, sched, prefix):
    """Place the correct choice at its scheduled letter and draw the picture options."""
    for i, q in enumerate(mc):
        pos = sched[i]
        q["pos"] = pos
        if q.get("drawn"):
            q["image"] = "mc_%s_%d" % (prefix, i + 1)
            mc_image(q["image"], q["right"], q["wrong"], pos)
        else:
            opts = list(q["wrong"])
            opts.insert(pos, q["right"])
            q["opts"] = opts
        q["pts"] = 2
        pl.mc.append(q)


def build_all():
    """Draw every picture for both tests; returns (practice plan, test plan)."""
    check_stereo_claims()
    old_img, old_scale = W.WS_IMG, W.SCALE
    W.WS_IMG, W.SCALE = TEST_IMG, SCALE
    import skel
    skel.PAD_RIGHT = 0.5
    try:
        pp = build_practice()
        tp = build_test()
    finally:
        W.WS_IMG, W.SCALE = old_img, old_scale
        skel.PAD_RIGHT = 0.0
    return pp, tp


if __name__ == "__main__":
    pp, tp = build_all()
    print("practice test:", len(pp.mc), "MC,", len(pp.p2), "predict,", len(pp.p3), "synthesis,", len(pp.p4), "mechanisms")
    print("test:", len(tp.mc), "MC,", len(tp.p2), "predict,", len(tp.p3), "synthesis,", len(tp.p4), "mechanisms")
    for name, pl in (("practice", pp), ("test", tp)):
        pts = sum(q["pts"] for q in pl.mc) + sum(q["pts"] for q in pl.p2 + pl.p3 + pl.p4 + pl.p5)
        print(name, "points:", pts, " answer letters:", "".join("ABCD"[q["pos"]] for q in pl.mc))
