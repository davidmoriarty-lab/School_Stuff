"""Shared helpers for the detailed answer keys (Honors and AP): paragraphs, headings, tables, and calculations written as real
stacked fractions (native Word equations).  Copied from the Acid-Base key builder so new keys can reuse it.

Calculation markup:  {top|bottom} stacked fraction   sqrt{...}   ^{...} superscript   _{...} subscript   **bold**
  ( ) and [ ] size with fractions.  Dimensional analysis is written as a chain:  22.0 g C₃H₈ × {1 mol C₃H₈|44.11 g C₃H₈} × ...
"""
import os, re
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from lxml import etree

FONT = "Calibri"


def run(p, text, size=10, bold=False, italic=False, color=None):
    r = p.add_run(text)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    r.font.size = Pt(size)
    r.bold, r.italic = bold, italic
    if color:
        r.font.color.rgb = RGBColor.from_string(color)
    return r


def rich(p, text, size=10, color=None, italic=False):
    for i, seg in enumerate(text.split("**")):
        if seg:
            run(p, seg, size, bold=(i % 2 == 1), color=color, italic=italic)


def para(d, text="", size=10, before=0, after=3, left=None, hang=None, keep=False, shade=None, color=None, bold=False, italic=False):
    p = d.add_paragraph()
    pf = p.paragraph_format
    pf.space_before, pf.space_after = Pt(before), Pt(after)
    if left is not None:
        pf.left_indent = Inches(left)
    if hang is not None:
        pf.first_line_indent = Inches(-hang)
    pf.keep_with_next = keep
    if shade:
        ppr = p._p.get_or_add_pPr()
        sh = OxmlElement("w:shd")
        sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), shade)
        ppr.append(sh)
    if text:
        if bold:
            run(p, text, size, bold=True, color=color, italic=italic)
        else:
            rich(p, text, size, color=color, italic=italic)
    return p


def heading(d, text, size=13, before=10):
    p = para(d, before=before, after=3, keep=True)
    run(p, text, size, bold=True)
    ppr = p._p.get_or_add_pPr()
    b = OxmlElement("w:pBdr"); bt = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "6"), ("space", "1"), ("color", "444444")):
        bt.set(qn("w:" + k), v)
    b.append(bt); ppr.append(b)
    return p


def cell_shade(c, fill):
    tcPr = c._tc.get_or_add_tcPr(); sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), fill); tcPr.append(sh)


def table(d, rows, widths, header=True, size=9):
    t = d.add_table(rows=len(rows), cols=len(rows[0]))
    t.style = "Table Grid"
    t.autofit = False
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            c = t.cell(i, j)
            c.width = Inches(widths[j])
            c.text = ""
            run(c.paragraphs[0], str(val), size, bold=(header and i == 0))
    for col, w in zip(t.columns, widths):
        col.width = Inches(w)
    return t



# ------------------------------------------------------------------ equations (real Word fractions)
# Calculation lines are written in a small markup and become native Word equations:
#   {top|bottom}  stacked fraction        sqrt{...}  square root      ^{...}  superscript     _{...}  subscript
#   **text**      bold                    ( ) and [ ] become real brackets that size with the fractions
import re
from lxml import etree

M_NS = "http://schemas.openxmlformats.org/officeDocument/2006/math"
W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
XML_NS = "http://www.w3.org/XML/1998/namespace"
_CLOSE = {"(": ")", "[": "]"}


def _m(tag, **attrs):
    e = etree.Element("{%s}%s" % (M_NS, tag), nsmap={"m": M_NS})
    for k, v in attrs.items():
        e.set("{%s}%s" % (M_NS, k), v)
    return e


def _w(tag, **attrs):
    e = etree.Element("{%s}%s" % (W_NS, tag))
    for k, v in attrs.items():
        e.set("{%s}%s" % (W_NS, k), v)
    return e


def _mrun(text, bold, size):
    r = _m("r")
    rpr = _m("rPr"); rpr.append(_m("nor")); r.append(rpr)
    wr = _w("rPr")
    wr.append(_w("rFonts", ascii="Cambria Math", hAnsi="Cambria Math", cs="Cambria Math"))
    if bold:
        wr.append(_w("b"))
    wr.append(_w("sz", val=str(int(size * 2))))
    r.append(wr)
    t = _m("t"); t.text = text; t.set("{%s}space" % XML_NS, "preserve"); r.append(t)
    return r


def _match(s, i, o, c):
    depth = 0
    for j in range(i, len(s)):
        if s[j] == o:
            depth += 1
        elif s[j] == c:
            depth -= 1
            if depth == 0:
                return j
    raise ValueError("unbalanced %r in %r" % (o, s))


def _split_top(s):
    depth = 0
    for j, ch in enumerate(s):
        if ch in "{([":
            depth += 1
        elif ch in "})]":
            depth -= 1
        elif ch == "|" and depth == 0:
            return s[:j], s[j + 1:]
    raise ValueError("fraction needs a | in %r" % s)


def _parse(s, size, fd=False):   # fd: inside a square root, always use real bracket groups
    items, buf, bold = [], "", False

    def flush():
        nonlocal buf
        if buf:
            items.append(_mrun(buf, bold, size))
            buf = ""

    i = 0
    while i < len(s):
        c = s[i]
        if s.startswith("**", i):
            flush(); bold = not bold; i += 2
        elif c == "{":
            j = _match(s, i, "{", "}")
            a, b = _split_top(s[i + 1:j]); flush()
            f = _m("f"); n = _m("num"); n.extend(_parse(a, size, fd)); dn = _m("den"); dn.extend(_parse(b, size, fd))
            f.append(n); f.append(dn); items.append(f); i = j + 1
        elif s.startswith("sqrt{", i):
            j = _match(s, i + 4, "{", "}"); flush()
            rad = _m("rad"); pr = _m("radPr"); pr.append(_m("degHide", val="1")); rad.append(pr); rad.append(_m("deg"))
            e = _m("e"); e.extend(_parse(s[i + 5:j], size, True)); rad.append(e); items.append(rad); i = j + 1
        elif c in _CLOSE:
            cl = _CLOSE[c]; j = _match(s, i, c, cl); flush()
            inner = _parse(s[i + 1:j], size, fd)
            takes_script = s[j + 1:j + 2] in ("^", "_") and s[j + 2:j + 3] == "{"
            tall = any(el.tag in ("{%s}f" % M_NS, "{%s}rad" % M_NS) for el in inner)
            if takes_script or tall or fd or c == "(":      # a real bracket group: sized to its contents, can carry an exponent
                dl = _m("d"); pr = _m("dPr"); pr.append(_m("begChr", val=c)); pr.append(_m("endChr", val=cl)); dl.append(pr)
                e = _m("e"); e.extend(inner); dl.append(e); items.append(dl)
            else:                         # plain brackets, e.g. [H+] or (15 mmol)
                items.append(_mrun(c, bold, size)); items.extend(inner); items.append(_mrun(cl, bold, size))
            i = j + 1
        elif c in "^_" and s[i + 1:i + 2] == "{":
            j = _match(s, i + 1, "{", "}")
            arg = _parse(s[i + 2:j], size, fd)
            m = re.search(r"[A-Za-z0-9.₀-₉]+$", buf)
            if m:
                base, buf = buf[m.start():], buf[:m.start()]
                flush(); base_el = _mrun(base, bold, size)
            elif not buf and items:
                base_el = items.pop()
            else:
                raise ValueError("nothing to attach %s to in %r" % (c, s))
            up = c == "^"
            sc = _m("sSup" if up else "sSub"); e = _m("e"); e.append(base_el); sc.append(e)
            sp = _m("sup" if up else "sub"); sp.extend(arg); sc.append(sp); items.append(sc); i = j + 1
        else:
            buf += c; i += 1
    flush()
    return items


def math_para(d, markup, size=10.5, before=0, after=2, left=0.25, shade="F2F2F2", keep=True):
    p = para(d, "", before=before, after=after, left=left, shade=shade, keep=keep)
    omp = _m("oMathPara"); pr = _m("oMathParaPr"); pr.append(_m("jc", val="left")); omp.append(pr)
    om = _m("oMath"); om.extend(_parse(markup, size)); omp.append(om)
    p._p.append(omp)
    return p




def math_line(d, markup, size=10.5, before=0, after=2, left=0.3, keep=True):
    """A calculation line shown as a native Word equation (no shading)."""
    return math_para(d, markup, size=size, before=before, after=after, left=left, shade=None, keep=keep)


def new_doc(footer_text, margins=0.7):
    d = Document()
    st = d.styles["Normal"]
    st.font.name = FONT
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    st.font.size = Pt(10)
    s = d.sections[0]
    s.page_width, s.page_height = Inches(8.5), Inches(11)
    s.left_margin = s.right_margin = Inches(0.8)
    s.top_margin = s.bottom_margin = Inches(margins)
    p = s.footer.paragraphs[0]
    run(p, footer_text + "  •  page ", 8, color="666666")
    for kind, txt in (("begin", None), (None, "PAGE"), ("end", None)):
        r = p.add_run(); r.font.size = Pt(8)
        if kind:
            fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), kind); r._r.append(fc)
        else:
            it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = txt; r._r.append(it)
    return d
