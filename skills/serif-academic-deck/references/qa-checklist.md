# Build and QA checklist

Ordered by how often each item bites. Work top to bottom; do not skip to the visual pass.

---

## 1. Run the two automated checks

```bash
python scripts/audit_deck.py deck.pptx                 # typography, palette, shape bounds
soffice --headless --convert-to pdf --outdir out deck.pptx
python scripts/audit_deck.py out/deck.pdf              # text overlap, out-of-bounds
```

Both must print `PASS`. What they cover and what they do not:

| Check | Catches | Cannot see |
|---|---|---|
| `.pptx` typography | wrong font, drifted hex, off-canvas shape, wrong canvas size | anything about laid-out text |
| `.pdf` layout | text-on-text collision, text outside the margin guards | font, colour, images, empty space |
| neither | bad composition, a page that floats, an illogical order | — |

The gap in the last row is the reason §3 exists.

---

## 2. Six implementation traps

These are not style rules; they are bugs that a correct-looking source file produces.

**Connector lines inherit the theme shadow.** A hairline drawn as a connector or an
autoshape keeps its `<p:style>` reference, which carries an outer shadow from the theme.
The result is a 0.75 pt rule rendering as a thick grey bar with a soft edge. Remove
`<p:style>` from the shape and set an empty `<a:effectLst/>`. Check any rule that looks
heavier than the others.

**`\n` inside a run does not create a paragraph break.** Splitting a two-line table cell
with a newline character gives unreliable results across renderers. Use two paragraphs.

**Cell borders must precede the cell fill in `tcPr`.** Element order in `a:tcPr` is
validated: `a:ln*` before the fill. Appending a border after the fill produces a file
PowerPoint may offer to repair, and LibreOffice silently ignores. Insert at position 0.

**Text sits below its box top.** A 16 pt run in a box anchored at `top` puts its baseline
roughly 10 px lower than the top edge suggests. Anything positioned relative to a text
box — a rule, a bar, a swatch — must allow 24–28 px before it can safely sit under the
text. Positioning at `+18` puts the element through the glyphs.

**A right-aligned number column eats the next column.** The number's right edge lands on
the following column's left edge and the row reads as one string. Give the number column
`rm = 26–30`. This one has shipped twice.

**Picture extent changes when the source has white margins.** A plate exported with a
large white border reaches further than its visible content, so a "height 450" placement
puts the drawing 60 px lower than expected. But the border with PIL
(`ImageChops.difference` + `getbbox`) before placing, then recompute the aspect ratio — a
near-square plate can become 2.3:1 after trimming, which changes the layout family.

---

## 3. Read the pages

Export every page to PNG and look at all of them, in order, twice.

**Pass 1 — as a reader.** Only the title. Read the titles in sequence: does the deck form
a navigable table of contents? A title that names nothing, or two titles that could be
swapped between their pages, is a defect.

**Pass 2 — as a compositor.** On each page:

- Does the content settle near `y ≈ 630–660`, or does it float in the top two-thirds?
- Is the first column flush with the left margin, and the last element flush with the
  right margin of its block?
- Does any block look like a card that should not be there, or a rule that is heavier
  than its neighbours?
- Is exactly one element the largest thing on the page?
- Would this page be legible at 60 % size from the back of a room?

**Pass 3 — as a proofreader.** Numbers next to their totals, units, plural agreement,
en dashes in ranges, and the same quantity never printed two different ways.

---

## 4. Defect list — the ones that recur

| Defect | Tell | Fix |
|---|---|---|
| Title wraps to two lines | page starts 60 px lower than its neighbours | hold the title to ≤ 44 characters at 41 pt |
| Table floats | bottom third empty | `Deck.fit_row_h(n_rows)` |
| Number rubs its neighbour | row reads as one string | raise the column's `rm` to 26–30 |
| Rule looks heavy | darker than the rule above it | the shape kept its theme shadow — strip it |
| Two greys on one page | captions differ in tone | pin to `#4B5B68`; a drifted hex is in the file |
| Rail does not stack | big figures at different x when flipped | pin `RAIL = 812` |
| Bar through a label | legend or bar crosses the text | allow 24–28 px below a text box before placing anything |
| Empty cell in a total row | trailing column looks broken | leave it empty and let the total row's rule close the table |
| Four sizes on one page | no clear hierarchy | three sizes maximum, title excluded |

---

## 5. Colour drift audit

Before delivery, list every distinct hex in the file. The set must equal the palette in
`style-spec.md` §5 and nothing else.

```bash
python scripts/audit_deck.py deck.pptx | grep colour
```

Hand-built decks accumulate near-duplicates — `173E63` beside `173B5F`, `2F628F` beside
`2D5D89`. They pass a visual check and fail a consistency check. The auditor knows the
common drifted values by name; anything it does not recognise is a colour you added and
must justify.
