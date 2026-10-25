#!/usr/bin/env python3
"""Smoke test: build a neutral placeholder deck, then audit it.

    python tests/test_smoke.py

Everything here is deliberately generic — placeholder labels, invented round
numbers, no subject matter. The point is to prove the builder emits what the
style spec describes and that the auditor passes it, not to present anything.

Prints `RESULT: PASS` or `RESULT: FAIL` and exits accordingly.
"""

import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "scripts"))

from pptx.enum.text import PP_ALIGN
from deckkit import Deck, GREY, LABEL, NAVY, T_BODY, T_NOTE, T_SECTION  # noqa: E402

OUT = HERE / "_out"


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    d = Deck()

    # 1 — cover
    d.cover(["A deck title", "in two lines"],
            subtitle="A subtitle that states the scope",
            meta="Occasion, date  ·  version  ·  location")

    # 2 — table with the stat rail
    s = d.page("A topic label, not an action title")
    d.lead(s, "One grey sentence under the title, kept to a single line.")
    d.table(s, Deck.ML, 196, [212, 156, 160, 132],
            ["Group", "Count", "Share", "Sources"],
            [["alpha", "1,200", "60.0%", "3"],
             ["beta", "520", "26.0%", "2"],
             ["gamma", "196", "9.8%", "1"],
             ["delta", "84", "4.2%", "5"],
             ["All groups", "2,000", "100%", "11"]],
            row_h=44, head_h=38, size=18, total_row=True, rms=[0, 20, 20, 14])
    d.stat(s, "2,000", "items on one grid",
           lines=["Numeric context line", "Second context line", "Third context line"],
           note="A closing note in the rail, one shade lighter than the body.")

    # 3 — full-width table with grouped rows and machine tokens.
    #     The table ends in a text column, so alignment is declared: the default
    #     right-aligns everything after column 0, which is right for numbers and
    #     wrong for prose.
    s = d.page("Rows that repeat a group share one rule")
    d.lead(s, "The token column is the only place a second typeface is allowed.")
    rows3 = [["alpha", "token_one", "28", "A short phrase describing the contents"],
             ["", "token_two", "252", "Another phrase, of similar length"],
             ["", "token_three", "252", "The third row of the same group"],
             ["beta", "token_four", "196", "A second group opens with a rule"],
             ["", "token_five", "125", "And continues beneath it"],
             ["gamma", "token_six", "4", "A one-line description"],
             ["All groups", "", "857", ""]]
    d.table(s, Deck.ML, 196, [136, 330, 104, 566],
            ["Group", "Token", "Count", "Composition"], rows3,
            row_h=Deck.fit_row_h(len(rows3)), head_h=34, size=15,
            total_row=True, group_rules=True,
            aligns=[PP_ALIGN.LEFT, PP_ALIGN.LEFT, PP_ALIGN.RIGHT, PP_ALIGN.LEFT],
            tokens=[False, True, False, False], rms=[0, 8, 26, 10])

    # 4 — two-column text, the reference deck's other workhorse page
    s = d.page("Two labelled columns")
    for i, (label, lines) in enumerate([
            ("First column", ["A line of body text.",
                              "Another line of body text.",
                              "A third line, same size."]),
            ("Second column", ["A parallel list.",
                               "Held to the same width.",
                               "And the same type size."])]):
        x = Deck.ML + i * (Deck.COL2 - Deck.ML)
        d.text(s, x, Deck.Y_SECTION, Deck.COLW, 36,
               [dict(t=label, size=T_SECTION, bold=True, color=LABEL)])
        d.text(s, x, Deck.Y_BODY, Deck.COLW, 250,
               [dict(t=ln, size=T_BODY, color=NAVY, space_after=6) for ln in lines])
    d.text(s, Deck.ML, Deck.Y_FOOT, Deck.CW, 80,
           [dict(t="A closing line in grey, sized one step below the body.",
                 size=T_NOTE, color=GREY, line=1.3)])

    return d.save(str(OUT / "smoke.pptx"))


def to_pdf(pptx):
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        for c in (r"C:\Program Files\LibreOffice\program\soffice.exe",
                  "/Applications/LibreOffice.app/Contents/MacOS/soffice"):
            if Path(c).exists():
                soffice = c
                break
    if not soffice:
        print("  soffice not found — skipping the layout half of the audit")
        return None
    subprocess.run([soffice, "--headless", "--convert-to", "pdf",
                    "--outdir", str(OUT), pptx],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return str(OUT / "smoke.pdf")


def run_audit(target, kind):
    r = subprocess.run([sys.executable, str(ROOT / "scripts" / "audit_deck.py"),
                        target], capture_output=True, text=True)
    print(r.stdout.rstrip())
    if r.returncode:
        print(f"  {kind} audit did not pass")
    return r.returncode == 0


def main():
    print("building smoke deck ...")
    pptx = build()
    ok = run_audit(pptx, "typography")

    pdf = to_pdf(pptx)
    if pdf:
        ok = run_audit(pdf, "layout") and ok

    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
