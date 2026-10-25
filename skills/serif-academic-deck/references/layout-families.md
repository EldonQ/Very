# Layout families

Seven page types cover this register. Every one is derived from the anchors in
`style-spec.md` §6 — no page invents its own `y`.

Pick the family from **the shape of the content**, not from a wish to vary the deck:

| Content | Family |
|---|---|
| Opening | 1 Cover |
| One enumeration that is the page | 2 Table page |
| An enumeration plus one number that dominates it | 3 Table + rail |
| A map, plate or chart plus its counts | 4 Figure + rail |
| Two parallel blocks of prose | 5 Two columns |
| Intervals along one dimension | 6 Span chart |
| Three or four parallel takeaways | 7 Closing columns |

Do not use the same family three pages running unless the content is genuinely a series
(enumerations of the same object at different scopes are a series; that is fine, and the
reader then benefits from the repetition).

---

## 1. Cover

| Element | Geometry |
|---|---|
| Title line 1 | x 72, y 58, 54 pt bold navy, width 1070 |
| Title line 2 | same box, second paragraph |
| Subtitle | x 76, y 350, 27 pt grey |
| Meta line | x 76, y 610, 24 pt grey |

- Two title lines maximum, and they must be a deliberate break — line 1 the subject,
  line 2 the scope. A single 54 pt line leaves the page top-heavy.
- No rule, no bar, no logo, no date block. The subtitle and the meta line carry everything.
- The gap between the title block (ends ≈ 200) and the subtitle at 350 is deliberate: the
  cover is the one page allowed a large silence.
- The meta line runs long: occasion, date, version, path. One line, grey, 24 pt.

---

## 2. Table page

| Element | Geometry |
|---|---|
| Title | y 42, 41 pt |
| Lead | y 120, 20 pt, one line |
| Table | x 72, y 196, widths summing to 1136 |

Use when the enumeration **is** the page — a full-width census with four to six columns.

- The lead line states what the table counts and over what domain. It is not a second
  title and it is not a conclusion.
- If the table has fewer than six rows, either add the rail (family 3) or increase the
  type size; a four-row table across 1136 px reads as a form.
- If the table needs more than six columns, the last one is usually not a column but a
  note — move it below the table as a 9 pt hairline caption.

---

## 3. Table + rail — the workhorse

| Element | Geometry |
|---|---|
| Title | y 42 |
| Lead | y 120 |
| Table | x 72, y 196, widths sum ≈ 660 |
| Big figure | x 812, y 190, 58 pt |
| Figure caption | x 815, y 276, 26 pt |
| Rail lines | x 815, y 330, 21 pt, up to three |
| Rail note | x 815, y 512, 19 pt grey, ≤ 3 lines |

Use when the table has a total worth stating twice — once in the total row, once as a
figure the room can read from the back.

- The table occupies 660 px, the rail 392, the gap 80. Do not widen the table into the
  gap; the white space between them is what makes the two blocks read as two blocks.
- The rail carries at most three numeric context lines and one note. Four lines means the
  rail is competing with the table.
- The rail's figure is the page's only 58 pt element. If the table also carries a bold
  total in 18 pt, that is fine — different roles, different sizes.

---

## 4. Figure + rail

| Element | Geometry |
|---|---|
| Plate | x 62–72, y 150, height 440–470, aspect preserved |
| Hairline caption | x 62, y 608, 9 pt grey |
| Rail | x 812, as family 3 |

The reference deck's most-used page: one plate of evidence on the left, its numbers on
the right.

- Place by **height**, not width, when the plate is portrait or square; place by width
  when it is wide. Compute from the real pixel aspect ratio, never from the box.
- Leave a 9 pt hairline caption under the plate for the units or the provenance. It is
  the only 9 pt text permitted outside a table.
- If the plate is wider than 740 px, it collides with the rail. At that point drop the
  rail and use family 2's full width with the caption below.

---

## 5. Two columns

| Element | Geometry |
|---|---|
| Column 1 label | x 72, y 155, 27 pt bold label-blue |
| Column 1 body | x 72, y 220, width 520, 21 pt navy |
| Column 2 label | x 675, y 155 |
| Column 2 body | x 675, y 220, width 520 |
| Closing line | x 72, y 610, 19 pt grey, full width |

Use for two parallel blocks of prose: before/after, observed/modelled, what we have /
what we lack.

- Both columns get the **same** label size and the same body size. Asymmetry here reads as
  an unfinished page.
- 83 px gutter between the columns. Do not widen it and do not centre the pair — the left
  column must keep the page margin.
- Body lines are short (≤ 60 characters). This is a list, not a paragraph.
- The closing line spans both columns and is the only element allowed below y 500.

---

## 6. Span chart

For intervals along one dimension — periods of record, coverage windows, project phases.

| Element | Geometry |
|---|---|
| Axis | x 158 → 1208, y 380, hairline |
| Axis ticks | every n units, tick 6 px, label 9 pt grey, y 390 |
| Row label | right-aligned, ending at x 150, 11 pt, one per row |
| Bar | height 13–18 px, row pitch 40 px, first row y 172 |
| Bar label | inside the bar, 8.5 pt, white, centred, only when the bar is ≥ 62 px wide |

- Bars start at the axis's left value, not at the plot's left edge, or the chart lies about
  where the record begins.
- Give every distinct bar meaning its own colour role and print a legend. Three colours
  (present / projected / partial) is the maximum; the legend sits on the title line's right,
  at 8.5 pt.
- Mark the present date with one thin vertical rule across all rows, labelled above it.
- A bar shorter than its own label gets no label. Never let a label overflow its bar.

---

## 7. Closing columns

| Element | Geometry |
|---|---|
| Column x | 72, 460, 848 (three) — 388 px pitch, 360 px width |
| Number | x, y 150, 9 pt label-blue |
| Heading | x+30, y 150, 10 pt label-blue, bold |
| Rule | x, y 174, width 360, hairline |
| Items | x, y 192, pitch 68, width 360, 11.5 pt body |

Use for three or four parallel takeaways, or for "settled / qualified / next".

- Every column holds the same number of items. A column with three beside a column with
  five reads as an omission.
- Each item is one sentence that fits two lines. A three-line item breaks the pitch.
- Close with a single full-width statement at y 486, separated by a heavier rule (1.5 pt
  navy), at 15 pt navy. This is the only page where the closing statement appears without
  being a note.
- No "Thank you" page. The closing statement is the last thing on the screen.
