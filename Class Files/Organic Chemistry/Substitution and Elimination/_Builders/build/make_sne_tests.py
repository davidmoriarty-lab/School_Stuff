"""Builds the Substitution and Elimination Practice Test and the parallel Test (student copy and answer key for each).

    python3 make_sne_tests.py

All data and pictures come from test_figs.py (every structure is checked with RDKit by verify_structures.py).
This file only lays the pieces out in Word.  Output: ../tests/<name>.docx  (and .pdf if LibreOffice is installed).
"""
import os, sys, subprocess
from PIL import Image
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import test_figs as T

OUT = os.path.join(HERE, "..", "..", "Tests")
IMG = T.TEST_IMG
FONT = "Calibri"
LETTERS = "ABCD"


def run(p, text, size=10.5, bold=False, italic=False, color=None):
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    r.bold, r.italic = bold, italic
    if color:
        r.font.color.rgb = RGBColor.from_string(color)
    return r


def par(d, before=0, after=0, left=0.0, keep=False, line=None):
    p = d.add_paragraph()
    f = p.paragraph_format
    f.space_before, f.space_after = Pt(before), Pt(after)
    f.left_indent = Inches(left)
    f.keep_with_next = keep
    if line:
        f.line_spacing = Pt(line)
    return p


def shade(p, fill):
    pPr = p._p.get_or_add_pPr()
    sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), fill)
    pPr.append(sh)


def rule(p):
    pPr = p._p.get_or_add_pPr()
    b = OxmlElement("w:pBdr")
    e = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "6"), ("space", "1"), ("color", "444444")):
        e.set(qn("w:" + k), v)
    b.append(e); pPr.append(b)


def set_cols(section, n, space=0.3):
    sp = section._sectPr
    for old in sp.findall(qn("w:cols")):
        sp.remove(old)
    c = OxmlElement("w:cols")
    c.set(qn("w:num"), str(n)); c.set(qn("w:space"), str(int(space * 1440)))
    if n > 1:
        c.set(qn("w:sep"), "1")
    sp.append(c)


def blank(d, pts):
    p = par(d, line=pts)
    run(p, " ", 2)


def picture(d, name, maxw, left=0.0, after=0, keep=False):
    path = os.path.join(IMG, name + ".png")
    w = min(Image.open(path).width / 200.0, maxw)
    p = par(d, after=after, left=left, keep=keep)
    p.add_run().add_picture(path, width=Inches(w))
    return p


def footer(d, text):
    p = d.sections[0].footer.paragraphs[0]
    p.alignment = 1
    run(p, text, 8, color="666666")


def new_doc(foot):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Inches(8.5), Inches(11)
    s.top_margin = s.bottom_margin = Inches(0.55)
    s.left_margin = s.right_margin = Inches(0.65)
    st = d.styles["Normal"]
    st.font.name, st.font.size = FONT, Pt(10.5)
    footer(d, foot)
    return d


def part_header(d, text, note=""):
    p = par(d, before=7, after=2, keep=True)
    run(p, text, 11.5, bold=True)
    if note:
        run(p, "   " + note, 9, italic=True, color="444444")
    rule(p)


def build(plan, title, prefix, key, mech_space=175):
    d = new_doc("Organic Chemistry  •  %s%s" % (title, "  •  ANSWER KEY" if key else ""))
    p = par(d, after=1)
    run(p, title + ("   (ANSWER KEY)" if key else ""), 17, bold=True)
    if not key:
        p = par(d, after=2)
        run(p, "Name: ________________________________      Date: ____________      Period: ______", 10.5)
    p = par(d, after=0)
    run(p, "Substitution and Elimination Reactions.  Draw every product that forms. Include stereochemistry only when the question asks for it.", 9, color="333333")
    rule(p)

    # ------------------------------------------------ Part I (two columns)
    part_header(d, "Part I: Multiple Choice", "(choose the best answer)")
    sec = d.add_section(WD_SECTION.CONTINUOUS)
    set_cols(sec, 2, 0.35)
    for i, q in enumerate(plan.mc, 1):
        p = par(d, before=4, after=1, keep=True)
        if q.get("drawn"): p.paragraph_format.keep_together = True
        run(p, "%d.  " % i, 10, bold=True)
        run(p, q["stem"], 10)
        if q.get("drawn"):
            picture(d, q["image"], 2.8, left=0.1, after=3)
        else:
            for k, o in enumerate(q["opts"]):
                p = par(d, left=0.25, after=0, keep=(k < 3))
                run(p, "%s.  %s" % (LETTERS[k], o), 9.5, bold=(key and k == q["pos"]))
        if key:
            p = par(d, left=0.25, after=2)
            run(p, "Answer %s.  %s" % (LETTERS[q["pos"]], q["why"]), 8.5, italic=True, color="1F4E79")
    sec = d.add_section(WD_SECTION.CONTINUOUS)
    set_cols(sec, 1)

    # ------------------------------------------------ Parts II and III
    def predict_block(items, ask_space=6):
        for q in items:
            p = par(d, before=5, after=0, keep=True)
            run(p, q["hint"], 9.5, italic=True)
            if q.get("text"):
                picture(d, ("a_" if key else "q_") + q["key"], 7.1, after=1, keep=not key)
                if key:
                    p = par(d, left=0.3, after=2); shade(p, "EAF1FB")
                    run(p, q["why"], 9, color="1F4E79")
                else:
                    for k, st in enumerate(q["steps"]):
                        p = par(d, before=2, left=0.2, keep=True)
                        run(p, st, 9.5)
                        if k < 2:
                            blank(d, 52)
                        else:
                            for _ in range(2):
                                p = par(d, left=0.3, line=19); run(p, "_" * 92, 9, color="999999")
                continue
            picture(d, ("a_" if key else "q_") + q["key"], 7.1, after=1)
            if key:
                p = par(d, left=0.3, after=2); shade(p, "EAF1FB")
                run(p, q["why"], 9, color="1F4E79")
            else:
                blank(d, ask_space)

    part_header(d, "Part II: Predict the Products", "(draw your answer to the right of the arrow)")
    predict_block(plan.p2)
    part_header(d, "Part III: Reagents and Synthesis", "(write the missing reagent, intermediate or reasoning)")
    predict_block(plan.p3)

    # ------------------------------------------------ Part IV mechanisms
    part_header(d, "Part IV: Mechanisms", "(use curved arrows to show electron movement)")
    for q in plan.p4:
        p = par(d, before=5, after=0, keep=True)
        run(p, q["hint"], 9.5, italic=True)
        picture(d, "p_" + q["key"], 6.0, after=0, keep=True)
        if key:
            picture(d, "m_" + q["key"], 7.1, after=1)
            p = par(d, left=0.3, after=2); shade(p, "EAF1FB")
            run(p, q["why"], 9, color="1F4E79")
        else:
            blank(d, mech_space)

    # ------------------------------------------------ Part V
    part_header(d, "Part V: Short Answer")
    for q in plan.p5:
        p = par(d, before=4, after=1, keep=True)
        run(p, "%d.  " % q["num"], 10, bold=True)
        run(p, q["text"], 10)
        if key:
            p = par(d, left=0.3, after=2); shade(p, "EAF1FB")
            run(p, q["why"], 9, color="1F4E79")
        else:
            for _ in range(3):
                p = par(d, left=0.3, line=19); run(p, "_" * 92, 9, color="999999")

    if key:
        p = par(d, before=8, after=0)
        run(p, "Multiple-choice answers: " + "   ".join("%d-%s" % (i, LETTERS[q["pos"]]) for i, q in enumerate(plan.mc, 1)), 9.5, bold=True)
    return d


def to_pdf(path):
    try:
        subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", os.path.dirname(path), path],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
    except Exception as e:
        print("PDF conversion skipped:", e)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    pp, tp = T.build_all()
    for plan, title, pre in ((pp, "Substitution and Elimination Practice Test", "pt"), (tp, "Substitution and Elimination Test", "tt")):
        for key in (False, True):
            path = os.path.join(OUT, title + (" - ANSWER KEY" if key else " - STUDENT") + ".docx")
            build(plan, title, pre, key, 175 if pre == "pt" else 105).save(path)
            to_pdf(path)
            print(path)
