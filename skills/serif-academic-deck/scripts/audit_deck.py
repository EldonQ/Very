#!/usr/bin/env python3
"""audit_deck — check a serif academic deck before delivery.

Two independent checks, chosen by the file you pass:

    python audit_deck.py deck.pdf            # layout: text-on-text overlap, out-of-bounds
    python audit_deck.py deck.pptx           # typography: slide size, fonts, colours, shape bounds

Why both: a PPTX carries no laid-out text geometry, so overlap can only be
measured after rendering; a PDF carries no font styles, so typography can only
be measured on the source. Export first, then check both.

    soffice --headless --convert-to pdf --outdir out deck.pptx
    python audit_deck.py out/deck.pdf --canvas 1280x720

Exit code 0 when clean, 1 when anything is reported.

Reading the result: these checks prove that nothing *collides* and nothing
*drifts*. They cannot tell you the page is well composed. Look at the rendered
pages as well — see references/qa-checklist.md.
"""

import argparse
import sys
from pathlib import Path

# Palette and typeface the style permits. Keep in step with scripts/deckkit.py.
ALLOWED_FONTS = {"Times New Roman", "Arial"}
ALLOWED_COLOURS = {
    "173B5F",  # navy
    "15212B",  # body
    "4B5B68",  # grey
    "2D5D89",  # label blue
    "B97821",  # ochre, flagged metric
    "D5DCE3",  # hairline
    "FFFFFF",  # ground
    "FFFF00",  # marker
}
# Hand-built decks drift into near-duplicates of the palette. Report them by name.
DRIFT = {"173E63": "173B5F", "1A3E61": "173B5F", "17232E": "15212B",
         "2F628F": "2D5D89", "536575": "4B5B68", "70808D": "4B5B68",
         "758AA0": "4B5B68"}


def audit_pdf(path, canvas, margin, bottom, tol):
    try:
        import pymupdf
    except ImportError:
        print("  pymupdf is required for the layout check: pip install pymupdf")
        return 1

    doc = pymupdf.open(str(path))
    W, H = canvas
    problems = 0

    for pno, page in enumerate(doc, 1):
        sx = W / page.rect.width
        sy = H / page.rect.height
        spans = []
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                for sp in line["spans"]:
                    if not sp["text"].strip():
                        continue
                    x0, y0, x1, y1 = sp["bbox"]
                    spans.append(dict(x0=x0 * sx, x1=x1 * sx,
                                      top=y0 * sy, bot=y1 * sy,
                                      base=sp["origin"][1] * sy,
                                      size=sp["size"] * sy,
                                      text=sp["text"].strip()))

        hits = []
        for i in range(len(spans)):
            for j in range(i + 1, len(spans)):
                a, b = spans[i], spans[j]
                ox = min(a["x1"], b["x1"]) - max(a["x0"], b["x0"])
                if ox <= tol:
                    continue
                # Judge collision by baseline proximity, not by box intersection.
                # A span's bbox is its line box, carrying ascent and descent
                # padding; a caption set directly under a large figure therefore
                # always shares pixels with it while the ink stays clear. Two
                # baselines closer than ~0.6 em with overlapping x ranges is the
                # signature of one line actually printed over another.
                if abs(a["base"] - b["base"]) >= 0.62 * min(a["size"], b["size"]):
                    continue
                hits.append((a["text"][:34], b["text"][:34], ox))

        oob = [s for s in spans
               if s["x0"] < margin - tol or s["x1"] > W - margin + tol
               or s["top"] < 0 or s["bot"] > bottom]

        if hits or oob:
            problems += len(hits) + len(oob)
            print(f"  page {pno}: {len(hits)} overlap(s), {len(oob)} out-of-bounds")
            for a, b, ox in sorted(hits, key=lambda x: -x[2])[:5]:
                print(f"     overlap  {a!r} x {b!r}  ({ox:.0f} px wide)")
            for s in oob[:5]:
                print(f"     bounds   x {s['x0']:.0f}..{s['x1']:.0f}  "
                      f"y {s['top']:.0f}..{s['bot']:.0f}  {s['text'][:38]!r}")
    return problems


def audit_pptx(path, canvas, margin, bottom, tol):
    try:
        from pptx import Presentation
    except ImportError:
        print("  python-pptx is required for the typography check: pip install python-pptx")
        return 1

    prs = Presentation(str(path))
    S = 9525
    W = prs.slide_width / S
    H = prs.slide_height / S
    problems = 0

    if abs(W - canvas[0]) > 1 or abs(H - canvas[1]) > 1:
        print(f"  canvas is {W:.0f}x{H:.0f}, expected {canvas[0]}x{canvas[1]}")
        problems += 1

    for pno, slide in enumerate(prs.slides, 1):
        fonts, colours, oob = set(), set(), []
        for sh in slide.shapes:
            if sh.left is not None and sh.top is not None:
                r, b = sh.left / S + sh.width / S, sh.top / S + sh.height / S
                if sh.left / S < -tol or sh.top / S < -tol or \
                   r > W + tol or b > H + tol:
                    oob.append((sh.name, sh.left / S, sh.top / S, r, b))
            tfs = []
            if sh.has_text_frame:
                tfs.append(sh.text_frame)
            if getattr(sh, "has_table", False) and sh.has_table:
                for row in sh.table.rows:
                    for cell in row.cells:
                        tfs.append(cell.text_frame)
            for tf in tfs:
                for para in tf.paragraphs:
                    for r_ in para.runs:
                        if not r_.text.strip():
                            continue
                        if r_.font.name:
                            fonts.add(r_.font.name)
                        try:
                            colours.add(str(r_.font.color.rgb))
                        except Exception:
                            pass

        bad_fonts = fonts - ALLOWED_FONTS
        drift = {c for c in colours if c in DRIFT}
        unknown = colours - ALLOWED_COLOURS - set(DRIFT)
        if bad_fonts or drift or unknown or oob:
            problems += len(bad_fonts) + len(drift) + len(unknown) + len(oob)
            print(f"  slide {pno}:")
            for f in sorted(bad_fonts):
                print(f"     font     {f!r} is outside the permitted pair")
            for c in sorted(drift):
                print(f"     drift    #{c} should be #{DRIFT[c]}")
            for c in sorted(unknown):
                print(f"     colour   #{c} is not in the palette")
            for name, l, t, r_, b in oob[:4]:
                print(f"     bounds   {name!r} {l:.0f},{t:.0f} -> {r_:.0f},{b:.0f}")
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file", help="deck.pdf (layout) or deck.pptx (typography)")
    ap.add_argument("--canvas", default="1280x720", help="WxH in px, default 1280x720")
    ap.add_argument("--margin", type=float, default=64, help="side/top guard in px")
    ap.add_argument("--bottom", type=float, default=700, help="bottom guard in px")
    ap.add_argument("--tol", type=float, default=2, help="tolerance in px")
    a = ap.parse_args()

    path = Path(a.file)
    if not path.exists():
        print(f"no such file: {path}")
        return 2
    w, h = (float(v) for v in a.canvas.lower().split("x"))
    canvas = (w, h)

    print(f"{path.name}  canvas {w:.0f}x{h:.0f}")
    if path.suffix.lower() == ".pdf":
        n = audit_pdf(path, canvas, a.margin, a.bottom, a.tol)
        what = "layout"
    elif path.suffix.lower() == ".pptx":
        n = audit_pptx(path, canvas, a.margin, a.bottom, a.tol)
        what = "typography"
    else:
        print("expected a .pdf or .pptx")
        return 2

    print(f"{what} audit: {'PASS' if n == 0 else f'{n} issue(s)'}")
    return 0 if n == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
