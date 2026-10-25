# Serif academic deck — style specification

A quiet, serif, one-ink presentation system for **deliberative content**: what exists,
how much of it there is, what it is made of, how a project stands. The audience is
informed and sceptical; the deck's job is to orient them, not to win an argument.

Measurements are in **pixels at 96 dpi on a 1280 × 720 canvas**. Font sizes are in
**points**, as PowerPoint stores them. Throughout: 1 pt = 1.333 px.

Every constant below was measured off a 24-page reference deck with a shape-and-run
audit, not chosen by taste. The raw counts are in §9 so the values can be re-derived.

---

## 1. The one thing to decide before styling

This system is a **register**, not an argument. Its page titles are short topic labels
(`Climate variables`, `Local deployment`, `How the themes divide`). That is the opposite
of the rule in action-title systems, and it is correct here for a specific reason:

| | Argument deck | Register deck (this system) |
|---|---|---|
| The audience asks | *What did you find?* | *What is there, and how much?* |
| Title job | states the takeaway | names the block being described |
| Page carries | figure + claim | table, list or figure + counts |
| Failure mode | label titles that hide the point | argued titles that editorialise an inventory |

Choose this system when the content is a **census** of things — layers, variables,
samples, sites, deliverables, project state — and the reader will use the pages as a
reference afterwards. Choose an action-title system when the pages must build a case.

Do not mix: a deck whose titles are sometimes labels and sometimes claims reads as two
documents stapled together.

What still applies from argument discipline:

- One block per page. If a page needs two unrelated headings, it is two pages.
- The title sequence should read as a table of contents someone could navigate by.
- No page asserts a conclusion its content does not show.

---

## 2. Canvas and ground

- 1280 × 720 px (13.333 × 7.5 in), 16:9.
- Ground: solid `#FFFFFF`. No fill object, gradient, texture, or watermark.
- **No chrome at all**: no top bar, no header rule, no footer rule, no page number,
  no logo, no section strip, no navigation. The page number is the one element people
  most want to add; leave it out — the deck is short and the pages are distinct.
- No cards, no bordered boxes, no rounded panels, no shadows, no badges, no icons.
- No decorative shape anywhere. The only non-text marks on a page are hairlines that
  carry tabular structure (§7).

---

## 3. Typeface

**Times New Roman for every run** — Latin, numerals, units, punctuation, CJK fallback.

This is the single strongest signal of the system. A sans-serif substitution anywhere
collapses the register into a generic slide deck. In the reference deck, all 202 text
runs resolved to Times New Roman with zero exceptions; hold that line.

- **One permitted second face**: `Arial`, used *only* for machine tokens — dataset keys,
  file names, record ids, field names (`hlu1km`, `source_doi_url`). Never for running
  text, never for titles, never for numbers in a table. Set it one step smaller than the
  surrounding text and colour it `#2D5D89` so it reads as an identifier rather than as
  emphasis.
- Bold is the only weight change available. No light, no semibold, no italics for
  emphasis (italic is acceptable only for a Latin species name or a quoted title).
- No letter-spacing anywhere. The system gets its calm from size and space, not tracking.

---

## 4. Type scale

| Role | pt | Colour | Where |
|---|---:|---|---|
| Cover title | 54 | navy | 1–2 lines, line spacing 1.12 |
| Cover subtitle | 27 | grey | one line, y 350 |
| Cover meta | 24 | grey | one line, y 610 |
| Page title | 41 | navy, bold | y 42, line spacing 1.1 |
| Lead line | 20 | grey | y 120, **one line only** |
| Column label | 27 | label blue, bold | two-column pages, y 155 |
| Big figure | 58 | navy, bold | the right-hand rail |
| Figure caption | 26 | grey | directly under the big figure |
| Body | 21 | body | lists in the rail or a column |
| Note | 19 | grey | closing line, footnote |
| Table body | 15–18 | body | scale with row count (§7) |
| Table header | 14 | navy, bold | |
| Machine token | 14–15 | label blue, Arial | identifier columns |
| Hairline caption | 9–10 | grey | figure credits, unit notes |

Three rules govern the scale:

1. **41 pt is the title, always.** Not 40, not 44. A title that does not fit at 41 pt is
   too long — shorten the words, do not shrink the type.
2. **Never more than three sizes on one page** (title excluded). A page with 21/19/15 and
   another with 25/21/18 are the same page; a page with five sizes is a defect.
3. **No text below 9 pt.** Anything that would need 8 pt is a note for the speaker, not
   for the slide.

---

## 5. Palette

| Role | Hex | Use |
|---|---|---|
| Navy | `#173B5F` | titles, totals, the big figure, key nouns |
| Body | `#15212B` | running text, table body |
| Grey | `#4B5B68` | lead lines, captions, notes, footnotes |
| Label blue | `#2D5D89` | column labels, machine tokens |
| Ochre | `#B97821` | **one flagged metric**, at most two runs in the whole deck |
| Marker | `#FFFF00` | run highlight, at most five runs on at most one page |
| Hairline | `#D5DCE3` | table rules, separators |

Rules:

- **Four working colours.** Navy, body, grey, label blue. Everything else is a quota.
- Navy is a *text* colour, not a fill. Never put a navy panel on a page, never a navy
  band behind the title.
- Ochre marks the one number the audience should stop on — a deficit, a count that
  contradicts expectation. Two uses maximum. If three numbers matter, the page has no
  single point.
- The marker is an **annotation**, not emphasis. In the reference deck it appears five
  times, all on one page, marking which entries in a list are the priority ones. Use it
  the same way or not at all. A deck that highlights something on every page has
  highlighted nothing.
- **Reject colour drift.** Building by hand, near-duplicates creep in: `#173E63` beside
  `#173B5F`, `#2F628F` beside `#2D5D89`, `#536575` beside `#4B5B68`. They are
  indistinguishable on screen and read as sloppiness in aggregate. The reference deck
  carries four such drifted values; do not reproduce them. Fix the hex to the table
  above and check programmatically (§8).

---

## 6. Grid

Two margins and six anchors. Derive every position from these; a hand-tuned `y` per page
is what makes a deck jump when flipped.

| Constant | Value (px) | Content |
|---|---:|---|
| `ML` | 72 | left margin — the title, the table's first column, the body |
| `MR` | 72 | right margin |
| `CW` | 1136 | content width |
| `Y_TITLE` | 42 | page title top |
| `Y_LEAD` | 120 | lead line |
| `Y_SECTION` | 155 | two-column section labels |
| `Y_BODY` | 220 | first body line |
| `COL2` | 675 | second text column x |
| `COLW` | 520 | text column width |
| `RAIL` | 812 | right-hand figure rail x |
| `RAILW` | 392 | rail width |
| `Y_FOOT` | 610 | closing note |

Notes that matter:

- **The rail x is fixed at 812.** In the reference deck it wanders between 804 and 858
  across pages, so the big figures do not stack vertically when the deck is flipped
  quickly. Pin it.
- Text set at `ML + 3` (75) rather than `ML` aligns optically with the table's first
  column, which starts at 72 with zero cell inset. Use 72 for anything that must line up
  with a rule, 75 for paragraphs.
- A table's first column starts at `ML` with **zero left inset** and no header rule
  overhang. The table's left edge must be the page margin, not margin + 10.
- Leave at least 20 px below the last element before 720. Content ending at 700 reads as
  finished; content ending at 716 reads as clipped.

---

## 7. Tables — the primary structure

This system carries most of its content in tables, so the table is where the style is
won or lost.

**Rules**

- Header row: bold, `#173B5F`, 14 pt, **bottom rule 1.25 pt navy**. No fill.
- Body rows: `#15212B`, bottom hairline **0.75 pt `#D5DCE3`**. No fill, no zebra.
- Total row: bold navy, **top rule 1.0 pt navy**, and no bottom rule. The table ends on
  the total.
- Group rule: when a column repeats a group label and the repeats are left blank
  (the reference pattern for `theme → datasets`), draw a **0.75 pt hairline above the
  first row of each group**. Without it the reader cannot see where one group ends.
- No vertical rules, ever. No outer border. No header fill. No banding.
- Cell padding: left 0 for the first column, 8 px elsewhere; 2 px top and bottom.
- Vertical alignment: middle. Line spacing 1.06.

**Alignment**

- First column left. Numbers right. A trailing prose column **left**.
- A right-aligned number column followed by a left-aligned text column needs
  **`rm = 26–30 px`**, or the number ends exactly where the text begins and the row reads
  as one string. This collision is invisible in the build output and obvious on the page.
- Declare alignment explicitly on any table whose last column is prose. A builder that
  defaults to `right` for every column after the first is right for numbers and wrong here.

**Row height**

Derive it from the row count so the table settles on `y ≈ 636`, not from habit:

```
row_h = max(28, (636 - table_top - header_h) / n_rows)
```

A fixed 31 px row height fills a thirteen-row page and strands a six-row page in the top
third. Text size follows: 17–18 pt for ≤6 rows, 15 pt for 7–10, 14–15 pt above that.
Never go below 13 pt in a table; split the table instead.

**Widths**

Set widths as integers that sum to the content width (1136 for a full-width table). Do
not rely on auto-layout — it redistributes columns by content length and destroys the
alignment the system depends on.

---

## 8. Verification

Two checks, and they answer different questions.

**Typography and palette — run on the `.pptx`.** Walk every run; assert the font is in
`{Times New Roman, Arial}`, the colour is in the table of §5, and no drifted hex appears.
Assert the canvas is 1280 × 720 and every shape lies inside it.

**Layout — run on a rendered `.pdf`.** Export via LibreOffice, then measure the text
spans:

```
soffice --headless --convert-to pdf --outdir out deck.pptx
python scripts/audit_deck.py out/deck.pdf --canvas 1280x720
```

Report any pair of spans whose bounding boxes intersect, and any span outside the margin
guards.

**Do not judge collisions by eye off a PNG.** A rendered page is scaled, so a 6 px
collision looks like an 11 px gap at one zoom and like a missing space at another. Two
defects in the reference build were "confirmed" by eye and then turned out to be 40 px
apart when measured, and one real 2 px overlap was missed entirely. Measure coordinates.

Both scripts are in `scripts/`. `tests/test_smoke.py` builds a placeholder deck and runs
both checks end to end.

---

## 9. Provenance of the constants

Measured from a 24-page reference deck (1280 × 720, all slides on the blank layout):

| Observation | Count | Consequence |
|---|---:|---|
| text runs resolving to Times New Roman | 202 / 202 | single typeface, no exceptions |
| runs at 41 pt | 23 | one page title size |
| runs at 54 pt | 3 | cover only |
| runs at 58 pt | 10 | one big-figure size |
| runs at 18–28 pt | 145 | the body band |
| runs at 0 pt outside 18–58 | 6 | the scale is closed |
| shapes with left edge at 72 | 29 | the margin |
| shapes with left edge at 75 | 24 | optical text offset |
| shapes with top at 42 | 23 | one title anchor |
| shapes with top at 155 | 13 | one section-label anchor |
| shapes with top at 220 | 12 | one body anchor |
| tables | 0 | tables here are an extension, specified in §7 |
| near-duplicate hexes | 4 | the drift the system must reject |
| text spans crossing the 72 px right margin | 6 | the overflow the system must clamp |

The reference deck carries no tables: its tables were added later, from the same grid and
the same two weights of rule, and are specified here because the register genre needs
them. Treat §7 as an extension of the measured system, not as a measurement.

Three defects were found in the reference deck while measuring it, and are corrected here
rather than reproduced: the right-hand rail drifts between x 804 and x 858, four
near-duplicate hexes make the greys inconsistent, and six text blocks run past the right
margin to x 1247 on a page whose content should stop at 1208. All three pass a visual
check and fail a consistency check — which is the argument for auditing by measurement
rather than by eye (§8).
