"""One-page BCA-table practice sheet (three problems on limiting reactant, theoretical yield and percent yield) and its answer key.

    python3 make_bca_practice.py [output folder]

Every number in the key is computed with the BCA engine from make_stoich.py (atomic masses to 0.01 g/mol).  The sheet is built as a
Word file with python-docx and converted to PDF with LibreOffice; the PDFs go in Unit 6 - Stoichiometry/Practice/.
"""
import os, sys, subprocess, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx.shared import Pt, Inches
from docx.enum.table import WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from make_unit5_test import new_doc, footer, run, rich, fmt, shade, rule
from make_stoich import Rxn, fm, grams, mm_exact, sf
import build_moles as B

HERE = os.path.dirname(os.path.abspath(__file__))
import paths as _paths
OUT = _paths.out(6, "Practice")
NAME = "Unit 6 - BCA Table Practice (Theoretical and Percent Yield)"

# (equation text, species [(coef, formula, role)], {reactant: grams}, product formula, actual yield, story)
PROBS = [
    dict(eq="Fe + CuSO₄ → FeSO₄ + Cu",
         sp=[(1, "Fe", "R"), (1, "CuSO4", "R"), (1, "FeSO4", "P"), (1, "Cu", "P")],
         start={"Fe": 5.00, "CuSO4": 10.0}, target="Cu", actual=3.80,
         story="A student places 5.00 g of iron filings in a solution containing 10.0 g of copper(II) sulfate. The copper that forms is filtered, dried and weighed: 3.80 g."),
    dict(eq="C₃H₈ + 5O₂ → 3CO₂ + 4H₂O",
         sp=[(1, "C3H8", "R"), (5, "O2", "R"), (3, "CO2", "P"), (4, "H2O", "P")],
         start={"C3H8": 11.0, "O2": 32.0}, target="CO2", actual=22.5,
         story="Propane (11.0 g) burns in a sealed container holding 32.0 g of oxygen. The CO₂ produced is captured and weighed: 22.5 g."),
    dict(eq="Mg(OH)₂ + 2HCl → MgCl₂ + 2H₂O",
         sp=[(1, "Mg(OH)2", "R"), (2, "HCl", "R"), (1, "MgCl2", "P"), (2, "H2O", "P")],
         start={"Mg(OH)2": 5.00, "HCl": 5.00}, target="MgCl2", actual=5.90,
         story="A antacid tablet model: 5.00 g of Mg(OH)₂ reacts with stomach acid containing 5.00 g of HCl. After the water is evaporated, 5.90 g of MgCl₂ is collected."),
]
PROBS[2]["story"] = "Milk of magnesia (5.00 g of Mg(OH)₂) reacts with an acid solution containing 5.00 g of HCl. After the water is evaporated, 5.90 g of MgCl₂ is collected."

for pr in PROBS:                                         # compute and check every problem
    pr["rx"] = Rxn(pr["sp"], {f: g / mm_exact(f) for f, g in pr["start"].items()})
    t = pr["rx"].get(pr["target"])
    pr["theo"] = grams(t["after"], pr["target"])
    pr["pct"] = 100 * pr["actual"] / pr["theo"]
    pr["lim"] = pr["rx"].lim["f"]
    rs = sorted(s["rxn"] for s in pr["rx"].sp if s["role"] == "R")
    assert rs[1] / rs[0] > 1.15, "the two mol rxn values are too close to tell apart"
    assert 70 < pr["pct"] < 99
assert [p["lim"] for p in PROBS] == ["CuSO4", "O2", "HCl"]


def pretty(f):
    return B.pretty(f)


def shade_cell(cell, fill):
    pr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), fill)
    pr.append(sh)


def cell_text(cell, text, size=9.5, bold=False, center=True):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = p.paragraph_format.space_after = Pt(0)
    if center:
        p.alignment = 1
    run(p, text, size, bold=bold)


def bca(d, rx, filled, row_h=0.25):
    n = len(rx.sp)
    t = d.add_table(rows=5, cols=n + 1)
    t.style = "Table Grid"
    t.autofit = False
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    w = [1.35] + [(7.3 - 1.35) / n] * n
    for col, wi in zip(t.columns, w):
        col.width = Inches(wi)
    labels = ["", "B   Before (mol)", "mol rxn  (÷ coefficient)", "C   Change (mol)", "A   After (mol)"]
    for r in range(5):
        t.rows[r].height = Inches(row_h)
        t.rows[r].height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        for c in range(n + 1):
            t.rows[r].cells[c].width = Inches(w[c])
        cell_text(t.rows[r].cells[0], labels[r], 8.5, bold=True, center=False)
        shade_cell(t.rows[r].cells[0], "EDEDED")
    for c, s in enumerate(rx.sp, 1):
        cell_text(t.rows[0].cells[c], "%s  (%d)" % (pretty(s["f"]), s["coef"]), 10, bold=True)
        shade_cell(t.rows[0].cells[c], "EDEDED")
        for r in range(1, 5):
            R = s["role"] == "R"
            if filled:
                vals = [fm(s["before"]), fm(s["rxn"]) if R else "—", ("−" if R else "+") + fm(abs(s["change"])), fm(s["after"])]
                cell_text(t.rows[r].cells[c], vals[r - 1], 9.5, bold=(r == 4 or (r == 2 and s is rx.lim)))
                shade_cell(t.rows[r].cells[c], "D9D9D9")
            else:
                cell_text(t.rows[r].cells[c], "—" if (r == 2 and not R) else "", 9)
    return t


def result_boxes(d, pr, filled):
    t = d.add_table(rows=2, cols=3)
    t.style = "Table Grid"
    t.autofit = False
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    heads = ["Limiting reactant", "Theoretical yield of %s (g)" % pretty(pr["target"]), "Percent yield"]
    vals = [pretty(pr["lim"]), "%s g" % sf(pr["theo"], 3), "%s%%" % sf(pr["pct"], 3)]
    for c in range(3):
        t.columns[c].width = Inches(7.3 / 3)
        t.rows[0].cells[c].width = Inches(7.3 / 3)
        t.rows[1].cells[c].width = Inches(7.3 / 3)
        cell_text(t.rows[0].cells[c], heads[c], 8.5, bold=True)
        shade_cell(t.rows[0].cells[c], "EDEDED")
        if filled:
            cell_text(t.rows[1].cells[c], vals[c], 10, bold=True)
            shade_cell(t.rows[1].cells[c], "D9D9D9")
        else:
            cell_text(t.rows[1].cells[c], "", 10)
    t.rows[1].height = Inches(0.32)
    t.rows[1].height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST


def space(d, pts):
    p = fmt(d.add_paragraph(), after=0)
    p.paragraph_format.line_spacing = Pt(pts)
    run(p, " ", 2)


def build(key):
    d = new_doc()
    s = d.sections[0]
    s.top_margin = s.bottom_margin = Inches(0.45)
    s.left_margin = s.right_margin = Inches(0.6)
    footer(d, "Honors Chemistry  •  Unit 6 BCA Table Practice" + ("  •  ANSWER KEY" if key else ""))
    p = fmt(d.add_paragraph(), after=1)
    run(p, "BCA Table Practice: Theoretical Yield and Percent Yield" + ("  (ANSWER KEY)" if key else ""), 15, bold=True)
    if not key:
        p = fmt(d.add_paragraph(), after=1); run(p, "Name: ______________________________      Date: ____________      Pd: ______", 10)
    p = fmt(d.add_paragraph(), after=2)
    run(p, "For each problem: convert the starting masses to moles, complete the BCA table (include the mol rxn row), find the limiting reactant, "
           "the theoretical yield, and the percent yield = actual ÷ theoretical × 100.  Atomic masses (g/mol): H 1.01, C 12.01, O 16.00, Mg 24.31, "
           "S 32.06, Cl 35.45, Fe 55.85, Cu 63.55.", 8.5, color="333333")
    rule(p)
    for i, pr in enumerate(PROBS, 1):
        p = fmt(d.add_paragraph(), before=4, after=1, keep=True)
        run(p, "%d.  %s" % (i, pr["eq"]), 10.5, bold=True)
        p = fmt(d.add_paragraph(), after=1, left=0.25, keep=True)
        rich(p, pr["story"], 9.5)
        if key:
            rx = pr["rx"]
            first = ", ".join("%s g %s ÷ %s g/mol = %s mol" % (sf(pr["start"][s["f"]], 3), pretty(s["f"]), "%.2f" % mm_exact(s["f"]), sf(s["before"], 3))
                              for s in rx.sp if s["role"] == "R")
            p = fmt(d.add_paragraph(), after=1, left=0.25, keep=True); shade(p, "F2F2F2")
            rich(p, "Moles: " + first, 9)
        else:
            p = fmt(d.add_paragraph(), after=0, left=0.25, keep=True)
            run(p, "Moles of each reactant (show work):", 8.5, italic=True, color="555555")
            space(d, 21)
        bca(d, pr["rx"], key)
        space(d, 3)
        result_boxes(d, pr, key)
        if key:
            rx = pr["rx"]
            p = fmt(d.add_paragraph(), after=0, left=0.25); shade(p, "F2F2F2")
            rich(p, "%s is limiting (mol rxn %s is the smallest, x = %s). Theoretical yield: %s mol %s × %s g/mol = **%s g**. "
                    "Percent yield: %s g ÷ %s g × 100 = **%s%%**." % (
                        pretty(pr["lim"]), sf(rx.x, 3), sf(rx.x, 3), sf(rx.get(pr["target"])["after"], 3), pretty(pr["target"]),
                        "%.2f" % mm_exact(pr["target"]), sf(pr["theo"], 3), sf(pr["actual"], 3), sf(pr["theo"], 3), sf(pr["pct"], 3)), 8.5)
        space(d, 5)
    return d


def to_pdf(docx_path, outdir):
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", outdir, docx_path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else OUT
    os.makedirs(out, exist_ok=True)
    tmp = os.path.join(out, "_build")
    os.makedirs(tmp, exist_ok=True)
    for key, suffix in ((False, ""), (True, " - ANSWER KEY")):
        dx = os.path.join(tmp, NAME + suffix + ".docx")
        build(key).save(dx)
        to_pdf(dx, out)
        print(os.path.join(out, NAME + suffix + ".pdf"))
    shutil.rmtree(tmp)
    for pr in PROBS:
        print(pr["eq"], "| LR", pr["lim"], "| theoretical", sf(pr["theo"], 4), "g | actual", pr["actual"], "| percent", sf(pr["pct"], 4))
