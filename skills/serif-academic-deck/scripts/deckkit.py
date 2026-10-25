"""deckkit — primitives for the serif academic deck.

Token values and geometry are the ones documented in ../references/style-spec.md.
Nothing in this module carries subject-matter content: every string is a parameter.

Coordinate system: the canvas is addressed in *pixels* at 96 dpi (1280 x 720 by
default) and converted to EMU internally. Font sizes are in *points*, as in
PowerPoint, so the numbers match the type scale in the style spec directly.

    from deckkit import Deck, NAVY, GREY
    d = Deck()
    s = d.page("A topic label, not an action title")
    d.table(s, Deck.ML, 200, [212, 156, 160, 132], ["A", "B", "C", "D"],
            [["x", "1", "2%", "3"]], total_row=True)
    d.save("out.pptx")
"""

from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree

# ---------------------------------------------------------------- palette
NAVY = "173B5F"    # titles, totals, key figures
BODY = "15212B"    # running text
GREY = "4B5B68"    # lead lines, captions, footnotes
LABEL = "2D5D89"   # column labels, machine tokens
OCHRE = "B97821"   # flagged metric; at most two runs in a deck
MARK = "FFFF00"    # marker highlight; at most one slide, five runs
RULE = "D5DCE3"    # hairline
WHITE = "FFFFFF"

SERIF = "Times New Roman"
TOKEN = "Arial"    # machine tokens only; never running text

# Near-neighbours that a hand-built deck drifts into. Reject them.
DRIFT = {"173E63", "2F628F", "536575", "70808D", "1A3E61", "758AA0"}

# ------------------------------------------------------------------ grid
ML, MR = 72, 72          # left / right margin
CW = 1280 - ML - MR      # 1136
Y_TITLE = 42             # page title top
Y_LEAD = 120             # one-line lead under the title
Y_SECTION = 155          # two-column section label
Y_BODY = 220             # first body line
COL2 = 675               # second text column x
COLW = 520               # text column width
RAIL = 812               # stat rail x — fixed; never hand-tune per page
RAILW = 392
Y_FOOT = 610             # bottom note

# type scale, pt
T_COVER = 54
T_COVER_SUB = 27
T_COVER_META = 24
T_TITLE = 41
T_LEAD = 20
T_SECTION = 27
T_STAT = 58
T_CAPTION = 26
T_BODY = 21
T_NOTE = 19
T_TABLE = 17
T_TABLE_HEAD = 14
T_TOKEN = 15
T_HAIR = 9


def E(v):
    """pixels -> EMU at 96 dpi."""
    return Emu(int(round(v * 914400 / 96.0)))


def rgb(h):
    return RGBColor.from_string(h)


def _strip(shape):
    """Remove the theme style block and the inherited shadow.

    A connector or autoshape that keeps its <p:style> renders with the theme's
    outer shadow, which turns a 0.75 pt hairline into a thick grey bar. This is
    the single most common reason a hand-built deck looks dirty.
    """
    st = shape._element.find(qn('p:style'))
    if st is not None:
        shape._element.remove(st)
    shape.shadow.inherit = False


class Deck:
    ML, MR, CW = ML, MR, CW
    Y_TITLE, Y_LEAD, Y_SECTION, Y_BODY = Y_TITLE, Y_LEAD, Y_SECTION, Y_BODY
    COL2, COLW, RAIL, RAILW, Y_FOOT = COL2, COLW, RAIL, RAILW, Y_FOOT

    def __init__(self, w=1280, h=720):
        self.prs = Presentation()
        self.prs.slide_width = Emu(int(w * 914400 / 96.0))
        self.prs.slide_height = Emu(int(h * 914400 / 96.0))
        self.w, self.h = w, h
        self._blank = self.prs.slide_layouts[6]

    # -------------------------------------------------------------- pages
    def add(self):
        return self.prs.slides.add_slide(self._blank)

    def cover(self, title_lines, subtitle=None, meta=None):
        """Opening page: two 54 pt lines, a 27 pt subtitle, a 24 pt meta line."""
        s = self.add()
        ry = 58
        paras = [dict(t=ln, size=T_COVER, bold=True, color=NAVY, line=1.12)
                 for ln in title_lines]
        self.text(s, ML, ry, 1070, 170, paras)
        if subtitle:
            self.text(s, ML + 4, 350, 1030, 48,
                      [dict(t=subtitle, size=T_COVER_SUB, color=GREY)])
        if meta:
            self.text(s, ML + 4, 610, 971, 34,
                      [dict(t=meta, size=T_COVER_META, color=GREY)])
        return s

    def page(self, title):
        """Content page header. Returns the slide; body starts at Deck.Y_BODY."""
        s = self.add()
        self.text(s, ML, Y_TITLE, CW, 62,
                  [dict(t=title, size=T_TITLE, bold=True, color=NAVY, line=1.1)])
        return s

    def lead(self, s, txt, y=Y_LEAD):
        """One grey sentence under the title. Keep it to a single line."""
        self.text(s, ML + 2, y, CW, 40, [dict(t=txt, size=T_LEAD, color=GREY, line=1.3)])

    # -------------------------------------------------------------- atoms
    def text(self, s, x, y, w, h, paras, anchor=MSO_ANCHOR.TOP):
        """paras: list of dicts {t | runs, size, color, bold, italic, font, line,
        align, space_before, space_after}. runs: [(text, {overrides})]."""
        tb = s.shapes.add_textbox(E(x), E(y), E(w), E(h))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        tf.vertical_anchor = anchor
        bodyPr = tf._txBody.find(qn('a:bodyPr'))
        for tag in ('a:normAutofit', 'a:spAutoFit'):
            el = bodyPr.find(qn(tag))
            if el is not None:
                bodyPr.remove(el)
        first = True
        for p in paras:
            para = tf.paragraphs[0] if first else tf.add_paragraph()
            first = False
            para.alignment = p.get('align', PP_ALIGN.LEFT)
            para.line_spacing = p.get('line', 1.18)
            if p.get('space_before') is not None:
                para.space_before = Pt(p['space_before'])
            if p.get('space_after') is not None:
                para.space_after = Pt(p['space_after'])
            for txt_, ov in (p.get('runs') or [(p.get('t', ''), {})]):
                r = para.add_run()
                r.text = txt_
                f = r.font
                f.name = ov.get('font', p.get('font', SERIF))
                f.size = Pt(ov.get('size', p.get('size', T_BODY)))
                f.bold = ov.get('bold', p.get('bold', False))
                f.italic = ov.get('italic', p.get('italic', False))
                f.color.rgb = rgb(ov.get('color', p.get('color', BODY)))
                if ov.get('hl'):
                    highlight(r)
        return tb

    def rule(self, s, x, y, w, color=RULE, pt=0.75):
        """A true hairline. Never use a filled rectangle for a rule."""
        ln = s.shapes.add_connector(1, E(x), E(y), E(x + w), E(y))
        _strip(ln)
        ln.line.color.rgb = rgb(color)
        ln.line.width = Pt(pt)
        return ln

    def block(self, s, x, y, w, h, fill=WHITE):
        """A bare fill with no border and no shadow. Rarely needed; never a card."""
        sp = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, E(x), E(y), E(w), E(h))
        _strip(sp)
        sp.fill.solid()
        sp.fill.fore_color.rgb = rgb(fill)
        sp.line.fill.background()
        return sp

    def stat(self, s, value, caption, lines=None, note=None,
             x=RAIL, y=190, w=RAILW):
        """The signature right-hand rail: one 58 pt figure and its caption."""
        self.text(s, x, y, w, 80, [dict(t=value, size=T_STAT, bold=True, color=NAVY, line=1.0)])
        self.text(s, x + 3, y + 86, w - 4, 36,
                  [dict(t=caption, size=T_CAPTION, color=GREY, line=1.24)])
        if lines:
            self.text(s, x + 3, y + 140, w - 4, 26 * len(lines) + 16,
                      [dict(t=ln, size=T_BODY, color=BODY, space_after=4) for ln in lines])
        if note:
            self.text(s, x + 3, y + 322, w - 8, 130,
                      [dict(t=note, size=T_NOTE, color=GREY, line=1.32)])

    def picture(self, s, path, x, y, w=None, h=None):
        kw = {}
        if w is not None:
            kw['width'] = E(w)
        if h is not None:
            kw['height'] = E(h)
        return s.shapes.add_picture(path, E(x), E(y), **kw)

    # -------------------------------------------------------------- table
    def table(self, s, x, y, widths, header, rows,
              row_h=38, head_h=34, size=T_TABLE,
              aligns=None, tokens=None, rms=None,
              total_row=False, group_rules=False, head_size=None):
        """Hairline table.

        widths     column widths in px; their sum is the table width
        rows       list of row lists; the last is the total row when total_row
        aligns     per-column PP_ALIGN; default left for col 0, right for the rest
        tokens     per-column bool; True renders machine tokens in Arial/LABEL
        rms        per-column right margin in px. Give a right-aligned number
                   column 26-30 px when a text column follows, otherwise the
                   number and that text collide on the page.
        group_rules draw a hairline above any body row whose first cell is filled
        """
        n = len(rows) + 1
        shape = s.shapes.add_table(n, len(widths), E(x), E(y),
                                   E(sum(widths)), E(head_h + row_h * (n - 1)))
        t = shape.table
        t.firstRow = False
        t.horzBanding = False
        t.vertBanding = False
        for i, wd in enumerate(widths):
            t.columns[i].width = E(wd)
        t.rows[0].height = E(head_h)
        for i in range(1, n):
            t.rows[i].height = E(row_h)

        aligns = aligns or [PP_ALIGN.LEFT] + [PP_ALIGN.RIGHT] * (len(widths) - 1)
        rms = rms or [8] * len(widths)
        hs = head_size if head_size is not None else max(size - 3, T_TABLE_HEAD - 1)

        for j, h_ in enumerate(header):
            c = t.cell(0, j)
            self._cell(c, h_, size=hs, color=NAVY, bold=True, align=aligns[j], rm=rms[j])
            _border(c, "b", NAVY, 1.25)

        starts = {i for i, rw in enumerate(rows, start=1) if rw[0] and i > 1} \
            if group_rules else set()
        for i, row in enumerate(rows, start=1):
            is_total = total_row and i == n - 1
            for j, v in enumerate(row):
                c = t.cell(i, j)
                colour = NAVY if is_total else BODY
                font = SERIF
                if tokens and tokens[j] and not is_total:
                    font, colour = TOKEN, LABEL
                self._cell(c, v, size=size, color=colour, bold=is_total,
                           align=aligns[j], font=font, rm=rms[j])
                if is_total:
                    _border(c, "t", NAVY, 1.0)
                else:
                    _border(c, "b", RULE, 0.75)
                    if i in starts:
                        _border(c, "t", RULE, 0.75)
        return shape

    @staticmethod
    def _cell(c, txt_, size=T_TABLE, color=BODY, bold=False, align=PP_ALIGN.LEFT,
              font=SERIF, lm=0, rm=8):
        c.margin_left, c.margin_right = E(lm), E(rm)
        c.margin_top = c.margin_bottom = E(2)
        c.vertical_anchor = MSO_ANCHOR.MIDDLE
        c.fill.background()
        tf = c.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.alignment = align
        p.line_spacing = 1.06
        r = p.add_run()
        r.text = txt_
        r.font.name = font
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = rgb(color)
        return r

    @staticmethod
    def fit_row_h(n_rows, top=196, bottom=636, head_h=34, floor=28):
        """Row height that makes a table of n_rows settle on `bottom`.

        A table given a fixed 31 px row height fills a long page and floats in
        the top third of a short one. Derive the height from the row count
        instead of picking it per page; the floor keeps short tables airy but
        not absurd.
        """
        return max(floor, int((bottom - top - head_h) / max(n_rows, 1)))

    def save(self, path):
        self.prs.save(path)
        return path


def highlight(run, color=MARK):
    """Marker behind a run. Use at most five runs in a deck, on one slide."""
    rPr = run.font._rPr
    hl = etree.SubElement(rPr, qn('a:highlight'))
    etree.SubElement(hl, qn('a:srgbClr')).set('val', color)
    latin = rPr.find(qn('a:latin'))
    if latin is not None:
        latin.addprevious(hl)
    return run


def _border(cell, edges, color=RULE, pt=0.75):
    tcPr = cell._tc.get_or_add_tcPr()
    for edge in edges:
        tag = qn('a:ln' + edge.upper())
        old = tcPr.find(tag)
        if old is not None:
            tcPr.remove(old)
        ln = etree.Element(tag)
        ln.set('w', str(int(pt * 12700)))
        ln.set('cap', 'flat')
        ln.set('cmpd', 'sng')
        ln.set('algn', 'ctr')
        sf = etree.SubElement(ln, qn('a:solidFill'))
        etree.SubElement(sf, qn('a:srgbClr')).set('val', color)
        etree.SubElement(ln, qn('a:prstDash')).set('val', 'solid')
        tcPr.insert(0, ln)   # a:ln* must precede the cell fill in tcPr
