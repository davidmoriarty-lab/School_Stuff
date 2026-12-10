"""Builds the Unit 6 (Stoichiometry) multiple-choice tests: four parallel versions (A-D, 10 questions each, one page) plus one teacher key.

Same blueprint in every version (see u6_items.py): 1-, 2- and 3-step stoichiometry, one particle-diagram limiting-reactant item,
one electron-configuration item, a limiting-reactant item from masses and a percent-yield item.  No BCA-table problems (those are on the free response).
Every answer is computed in code; every wrong choice is a named mistake.     python3 make_unit6_mc.py
"""
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from docx.enum.section import WD_SECTION
from make_unit5_test import new_doc, set_cols, run, rich, fmt, shade, rule, footer
from make_stoich_test import cell_text, shade_cell
import u6_items as U
import paths as _paths

# No grey shading anywhere in these documents (keeps them looking plain): turn the shared shading helpers into no-ops.
import make_stoich_test as _mst
_mst.shade_cell = lambda *a, **k: None
_mst.shade = lambda *a, **k: None
shade_cell = lambda *a, **k: None

OUT = _paths.out(6, "Multiple Choice")
ATOMIC = ("Atomic masses (g/mol): H 1.01, C 12.01, N 14.01, O 16.00, Na 22.99, Mg 24.31, Al 26.98, S 32.06, Cl 35.45, K 39.10, Ca 40.08, "
          "Fe 55.85, Zn 65.38.   At STP, 1 mol of gas = 22.4 L.")


def positions(v):
    """Which letter holds the correct answer for each of the 10 questions: 2 or 3 of each letter, never three in a row."""
    rnd = random.Random("u6mc" + v)
    while True:
        s = list("ABCD" * 3)[:10]
        s = list("AABBCCDDAB")
        rnd.shuffle(s)
        if all(not (s[i] == s[i + 1] == s[i + 2]) for i in range(8)) and all(s.count(c) >= 2 for c in "ABCD"):
            return ["ABCD".index(c) for c in s]


def choice_lists(v):
    items = U.mc_version(v)
    pos = positions(v)
    out = []
    for it, p in zip(items, pos):
        lst = list(it["wrong"])
        lst.insert(p, it["right"])
        out.append(lst)
    return items, pos, out


def build_student(v):
    items, pos, ch = choice_lists(v)
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Stoichiometry  •  Multiple Choice  •  Version " + v)
    p = fmt(d.add_paragraph(), after=2); run(p, "Stoichiometry: Multiple Choice", 16, bold=True); run(p, "     Version " + v, 11, bold=True, color="555555")
    p = fmt(d.add_paragraph(), after=2); run(p, "Name: ______________________________      Pd: ______      Date: ____________", 10.5)
    p = fmt(d.add_paragraph(), after=3)
    run(p, "Circle the best answer for each question. Use the margins for your work. Bring a calculator.", 9, color="555555")
    p = fmt(d.add_paragraph(), after=3)
    run(p, ATOMIC, 8.5, color="333333")
    rule(p)
    sec = d.add_section(WD_SECTION.CONTINUOUS)
    set_cols(sec, 2)
    for i, it in enumerate(items):
        p = fmt(d.add_paragraph(), before=5, after=1, left=0.25, hang=0.25, keep=True)
        run(p, "%d." % (i + 1), 10, bold=True); run(p, "\t" + it["q"], 10, bold=True)
        if it["fig"]:
            pf = fmt(d.add_paragraph(), left=0.25, after=1, keep=True)
            pf.add_run().add_picture(it["fig"], width=Inches(2.5))
        for k, c in enumerate(ch[i]):
            p = fmt(d.add_paragraph(), left=0.55, hang=0.25, keep=(k < 3))
            run(p, "%s.\t%s" % ("ABCD"[k], c), 10)
    return d


def build_key():
    d = new_doc()
    footer(d, "Honors Chemistry  •  Unit 6 Multiple Choice  •  TEACHER KEY (all versions)")
    p = fmt(d.add_paragraph(), after=2); run(p, "Stoichiometry Multiple Choice: TEACHER KEY (versions A–D)", 15, bold=True)
    p = fmt(d.add_paragraph(), after=3)
    run(p, "Every value is computed in code (atomic masses to 0.01 g/mol, 22.4 L/mol at STP), and every wrong choice is a specific mistake: "
           "an inverted mole ratio, a skipped mole ratio, a skipped molar-mass step, or the wrong species' molar mass. "
           "All four versions use the same reactions and the same ten questions as Version A; only the starting numbers (and the particle counts) change, so they are matched in difficulty: "
           "1 mole to mole (1 step); 2 moles to grams and 3 grams to moles (2 steps); 4 liters to grams, 5 grams to grams and 6 grams to liters (3 steps); "
           "7 particle diagram, limiting reactant (the limiting reactant is the one with MORE particles, so counting particles gives the wrong answer); "
           "8 electron configuration of an ion; 9 limiting reactant from two masses; 10 percent yield from a 3-step theoretical yield.", 9, color="555555")
    rule(p)
    for v in U.VERSIONS:
        items, pos, ch = choice_lists(v)
        p = fmt(d.add_paragraph(), before=6, after=2, keep=True)
        run(p, "Version %s" % v, 11.5, bold=True)
        run(p, "     answer pattern: " + " ".join("%d%s" % (i + 1, "ABCD"[pos[i]]) for i in range(10)), 8.5, color="555555")
        tbl = d.add_table(rows=1, cols=4)
        tbl.style = "Table Grid"
        for c, t in zip(tbl.rows[0].cells, ["#", "Ans", "Correct choice", "Why"]):
            c.text = ""
            run(c.paragraphs[0], t, 8.5, bold=True)
            shade_cell(c, "D9D9D9")
        for i, it in enumerate(items):
            row = tbl.add_row().cells
            for c, t in zip(row, [str(i + 1), "ABCD"[pos[i]], it["right"], it["why"]]):
                c.text = ""
                run(c.paragraphs[0], t, 8, bold=(c is row[1]))
        tbl.autofit = False
        ws = [0.3, 0.4, 1.5, 5.1]
        for col, w in zip(tbl.columns, ws):
            col.width = Inches(w)
        for r in tbl.rows:
            for c, w in zip(r.cells, ws):
                c.width = Inches(w)
    return d


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for v in U.VERSIONS:
        path = os.path.join(OUT, "Unit 6 - Stoichiometry - Multiple Choice Test - VERSION %s.docx" % v)
        build_student(v).save(path)
        print(path)
    k = os.path.join(OUT, "Unit 6 - Stoichiometry - Multiple Choice Test - TEACHER KEY (all versions).docx")
    build_key().save(k)
    print(k)
