---
name: serif-academic-deck
description: "Build quiet, serif, register-style academic decks in PowerPoint for content that is a census rather than a case: data inventories, dataset or layer counts, variable lists, method overviews, project status and resource summaries. The system is Times New Roman throughout, one navy ink with a grey hierarchy, hairline tables instead of cards, one 58 pt figure in a fixed right-hand rail, topic-label titles, and no chrome of any kind — no header bar, footer, page number, icon or decoration. Use when the user asks for a formal or academic briefing built on tables and counts. Not for figure-led results talks that must argue a finding; those need an action-title system. Content-agnostic: never copies subject matter, wording, numbers or branding from a reference deck."
agent_created: true
---

# Serif Academic Deck

A restrained presentation system for **deliberative content** — the kind of page that
answers *what exists, how much of it, and what it is made of*. One typeface, one ink,
hairline tables, a single large figure per page, and no furniture at all.

The look is a printed register: a typed report set on white paper, not a slide template.

## When to use this, and when not to

This system produces a **register**, not an argument. Its page titles are short topic
labels. That is deliberate, and it is the opposite of action-title systems — so pick the
genre before you pick the style.

**Use it when** the content is a census the reader will navigate afterwards:

- data or dataset inventories, layer and variable counts, coverage summaries
- method and pipeline overviews
- project status, deliverable lists, resource or licence summaries
- any deck whose pages will be looked at again as a reference

**Do not use it when** the pages must build a case — a results talk, a defence, a
findings briefing. Those need titles that state claims, figures that carry the evidence,
and a conclusion per page. Use an action-title system for that; the two must not be mixed
in one deck.

If the user asks for "an academic deck" without saying which, ask one question: *is this
a census of what exists, or an argument about what you found?* That single answer decides
the genre.

## Workflow

**Order matters. Facts before geometry, geometry before rendering.**

1. **Fix the genre.** Confirm the deck is a register (§ above). If it is an argument,
   stop and use an action-title system.

2. **Build the census on paper first.** Write every page as rows of
   `(group, item, count, composition)` before opening any tool. The register lives or
   dies on whether those numbers are right.

3. **Recompute every number from its own row.** A count must be arithmetically
   reproducible from the composition stated beside it — `461 year-scenarios × 8 classes
   × 5 apertures = 18,440`. A total row must equal the sum of the rows above it. Never
   copy a number from a document or a previous deck; re-derive it and let the arithmetic
   be visible on the page, so the room can check it while you talk.

4. **Assign one layout family per page** from `references/layout-families.md`. Pick by
   the shape of the content. Do not invent a page type because the deck feels repetitive.

5. **Derive the geometry.** Table row height from the row count
   (`Deck.fit_row_h`), column widths as integers summing to the content width, figure
   placement from the real pixel aspect ratio. Never hand-tune a `y` per page.

6. **Build with `scripts/deckkit.py`.** It carries the palette, the type scale, the
   anchors and the table rules as constants. Do not re-declare them in the deck script.

7. **Audit both ways.** `scripts/audit_deck.py` on the `.pptx` for type, colour and
   bounds; on a rendered `.pdf` for text collisions. Both must pass. See
   `references/qa-checklist.md`.

8. **Read every page.** Export to PNG and go through the three passes in the checklist.
   A passing audit is not evidence that the deck looks right.

9. **Deliver the `.pptx` editable**, plus a PDF if the deck is going to be shared or
   reviewed away from a machine with PowerPoint. If the user will speak from it, offer a
   bilingual speaker script as a separate markdown file — never as slide notes that
   duplicate the table.

## The non-negotiables

Full values and their measurements are in `references/style-spec.md`. These are the
five that decide whether a page belongs to the system at all.

**One typeface.** Times New Roman for every run. Arial only for machine tokens — dataset
keys, file names, field names — set one step smaller in `#2D5D89`. A sans-serif
substitution anywhere collapses the register.

**Four working colours, two on quota.** Navy `#173B5F` (titles, totals, the big figure),
body `#15212B`, grey `#4B5B68` (leads, captions, notes), label blue `#2D5D89` (column
labels, tokens). Ochre `#B97821` flags one metric, twice per deck at most. Yellow
`#FFFF00` marks a run, five times on one page at most. Reject near-duplicate hexes.

**41 pt titles, always.** Not 40, not 44. A title that will not fit at 41 pt is too long
— hold it to about 44 characters and shorten the words. Three type sizes per page,
maximum, title excluded.

**No chrome.** No header bar, footer, page number, logo, section strip, card, panel,
rounded corner, shadow, badge, icon, or decorative shape. The only non-text marks are
hairlines carrying tabular structure.

**Tables are hairline, never filled.** Navy header with a 1.25 pt bottom rule, body rows
with 0.75 pt bottom hairlines, total row with a 1.0 pt top rule and no bottom rule. No
vertical rules, no outer border, no zebra, no header fill.

## Content independence

This skill defines form only. It must not embed or distribute a source deck, its images,
data, counts, research claims, institution names, person names, project names, or
topic-specific wording.

The constants were measured off a reference deck, and the measurements are recorded in
`references/style-spec.md` §9 as counts and sizes — never as content. When showing a
layout, use neutral placeholders: `[Group]`, `[Item]`, `[Count]`, `[Composition]`,
`[Label]`, `[Note]`. `tests/test_smoke.py` is written entirely in placeholders and shows
the intended level of abstraction.

## Bundle

| Path | Holds |
|---|---|
| `scripts/deckkit.py` | colour, type scale, anchors, `Deck` with `cover` / `page` / `lead` / `text` / `rule` / `stat` / `picture` / `table` / `fit_row_h` |
| `scripts/audit_deck.py` | typography and palette audit on `.pptx`; text collision and bounds audit on `.pdf` |
| `references/style-spec.md` | canvas, typeface, type scale, palette, grid, table specification, verification, provenance of the constants |
| `references/layout-families.md` | the seven page types with exact geometry and what breaks each |
| `references/qa-checklist.md` | the two automated checks, six implementation traps, three reading passes, the recurring defect list |
| `tests/test_smoke.py` | builds a four-page placeholder deck and audits it end to end |

Dependencies: `python-pptx` to build, `pymupdf` plus LibreOffice (`soffice`) to verify
layout. The typography audit needs only `python-pptx`.

## Quality bar

Deliver only when all of these hold:

- every count is reproducible from the composition printed beside it, and every total
  equals the sum of its rows;
- titles read as a navigable table of contents and fit on one line at 41 pt;
- both audits pass — no collision, no out-of-bounds text, one font set, one palette;
- tables settle near `y ≈ 630` rather than floating, and the first column is flush with
  the left margin;
- no page carries a card, panel, chip, icon or decoration;
- the largest element on each page is the number or table the page is about;
- the deck opens with a cover and ends on content, with no "thank you" page;
- read at 60 % size, every page still makes its single point.

## Provenance

The constants are measurements, not preferences: a 24-page reference deck was audited
shape by shape and run by run, and the counts are tabulated in `references/style-spec.md`
§9. Three things the reference deck did badly are corrected rather than copied — a
right-hand rail that drifted between x 804 and x 858 across pages, four near-duplicate
hexes that made the greys inconsistent, and six text blocks running past the right margin
to x 1247 on a page that should stop at 1208. Tables were not present in the reference at
all; the table specification in §7 is an extension built from the same grid and the same
two rule weights, and is documented as an extension.
