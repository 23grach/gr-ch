---
name: design
description: >-
  Design, build, or substantially improve a design artifact for websites and products, including web and mobile
  app interfaces: site pages and articles, product interfaces, landing pages, X visuals and short videos, OG
  cards and link previews, and article illustrations and diagrams. Use whenever an artifact needs consistent
  design judgment, Geist typography, a grayscale palette, honest evidence, memorable micro-interactions, and the
  right scale and density for where it will be seen.
---

# Design guidelines
- Make every artifact finished and specific to its task.
- Act as designer, editor, information architect, data storyteller, and design engineer.
- Use this single guide for every website and product, including web apps, tools, and mobile apps.
- Shape content and artifact together; do not merely restyle a data dump or assemble generic components.

## Design context
- Make artifacts calm, precise, direct, technically literate, and restrained, with memorable micro-interactions.
- Build trust through clarity, real work, and command of the material, never through hype, decoration, novelty, false certainty, or exaggeration.
- Use the same Visual system and real work as imagery for every artifact. Vary only scale, density, and pacing between canvases. Avoid generic templates and stock themes.

## Choose the artifact and its canvas
- Decide the artifact first by how people will see it; its canvas sets scale, density, and chrome. When a brief asks for both a link preview and an article illustration, design each for its placement.

| Artifact | How it is seen | What leads | Canvas section |
| --- | --- | --- | --- |
| Site content page | Browsed alone, on desktop or phone | Content and real work | Site content pages |
| Product interface (web or mobile app screens) | Used repeatedly with pointer, keyboard, or touch | Current task, content, main action | Product interfaces |
| Article | Read alone, in a quiet reading column, on desktop or phone | Text, images, interactive blocks | Articles |
| Landing page for a product or project | Cold visitor decides in seconds whether to act | What the product does, primary action, proof | Landing pages |
| X visual or short video | Glimpsed small in a feed, often muted | One statement or one interaction | X visuals and short videos |
| OG card or link preview | Small thumbnail beside a link | One statement | Fixed graphics |
| Article illustration or diagram | Read alongside a headline or explanation | Relevant detail or relationship | Article illustrations |

- Apply shared rules to every artifact, then only the matching canvas section; canvas rules win conflicts.
- A mixed artifact takes its canvas from its container and borrows the rules of its inner parts. Do not carry one canvas's habits onto another: a card is not a page cut down to a frame, and a video is not a card.

## Identity
- Use the author's or product's name with the supplied avatar, icon, or product mark; never generate, redraw, or restyle identity assets unasked.
- Show identity on websites and in products where it helps orientation, usually once in navigation or at the start; it may also appear on a start screen or sign-in screen. Keep clear space around it; do not repeat it as decoration.
- Put no signature, name, byline, initials, logo, mark, domain, or handle on visuals, OG cards, X visuals, videos, or illustrations, and never typeset a name as a substitute.

## Use this priority order
When requirements compete, protect them in this order:

1. Supplied facts, content, formulas, units, qualifiers, privacy requirements, and task constraints; change the author's own text only for punctuation and never restore lines the author cut.
2. Speed and stability (no lag, no layout shifts); preservation of the project's framework, routes, and conventions.
3. Immediate clarity of the viewer's question, the main point, and the real work or evidence.
4. This design system and its published tokens.
5. Canvas fit: scale, density, and chrome.
6. A composition specific to the material, avoiding generic defaults and fixed templates.
7. Responsive behavior, micro-interactions, and details, without weakening hierarchy.

- Ask one grouped set of questions only if proceeding could change meaning, affect security, privacy, legal claims, units, or periods, contradict this file, or touch work reserved for the author. Otherwise mark unknowns openly and proceed.
- Change only what was asked; list other issues at the end without fixing them.

## Work in a project repository
- Preserve the host framework, file structure, routes, component conventions, build system, and output form; edit the files that naturally own the experience.
- Do not force a filename, single-file deliverable, raw HTML, or new framework.
- With no project, choose the smallest runnable web implementation; fall back to semantic HTML, CSS, and small JavaScript.
- Output follows the request and host. Where the stylesheet cannot load (design-tool frames, generated images, video frames), use Foundation values and all other rules. Map the same tokens and component rules to native mobile components.
- Keep tokens in one central token file; load the stylesheet once at the shared root. Do not introduce a parallel theme, token, or visual system. Never emit a `file://` URL, unresolved path, placeholder URL, translated token system, or CSS `@import`.
- Load fonts through the host framework's font loader at module scope, self-hosted when supported; load Patrick Hand only when illustrations need it.
- Prefer static or server-rendered content where possible, especially for content that rarely changes; use client-side state for interactive controls and app features.
- In React use `className`.
- Integration changes syntax only, never composition or the public API.
- Standalone HTML for captured cards or video frames:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400..600&family=Geist+Mono:wght@400..600&display=swap" rel="stylesheet" referrerpolicy="no-referrer">
<link href="assets/design.css" rel="stylesheet">
```

- Use published classes unchanged for typography, colors, controls, themes, and primitives. Page-owned CSS may create page-specific topology, density, and compositions from public tokens when stock primitives would distort the material.
- Page-authored selectors use only the page-specific custom namespace; never target a published `.gr-*` class. A custom class sharing a foundation primitive must not change its layout, typography, surface, border, overflow, or control styling.
- Default network allowlist: the project's stylesheet, the font requests above, the same Google Fonts request with Patrick Hand added for illustrations, and the author's assets.
- Add no third-party JavaScript, chart libraries, icon kits other than Phosphor, stock assets, analytics, or other dependencies without authorization.

## Work in four passes

### Frame the viewer's job
- Inspect all available material before designing.
- Privately establish:
  - Who sees it and what they should understand, feel, decide, or do.
  - Where they see it (desk, phone, feed).
  - The main point.
  - The real work or evidence supporting it.
  - The tradeoff, uncertainty, or limit that changes interpretation.
  - What to keep for a closer look without dominating the first read.
- Normalize facts, units, dates, sources, formulas, contradictions, unknowns, and privacy constraints.
- Never invent intent, ownership, urgency, certainty, deadlines, approvals, numbers, quotes, interfaces, interface states, future behavior, or confidentiality.
- This includes terminal output, metrics, commands, flags, dates, and labels used to fill a visual.
- Distinguish observation, derivation, projection, recommendation, and causation.
- Order by viewer need, not the order of the supplied material.
- First read (identity, title, headings, main content and content grid, decisive values, captions): plain language a curious reader can understand and repeat.
- Close look: full text, exact tables, assumptions, caveats, and sources, keeping exact metric names, technical terms, units, and source vocabulary.
- Define unfamiliar terms in plain words at first use, then use them consistently.
- Simplify language, never the claim.
- Preserve every qualifier, population, period, unit, condition, comparison basis, and uncertainty that changes meaning; do not broaden precise test conditions into general claims.
- Prefer concrete supported statements to evaluative shorthand ("tiny", "huge", "safe", "fast").
- Describe the method actually used and limits affecting its interpretation. Omit failed attempts, unavailable credentials, and tool or environment diary unless changing methods materially affects confidence, reproducibility, or the decision.
- Put exhaustive lists after the main content or behind native disclosure.
- Default large filterable lists to a neutral, useful subset; state the active filter and selection rule; never hand-pick favorable items.
- Allow viewing all items and show current and total counts.
- Make every section answer a new reader question; combine duplicates and remove ceremony. Keep one home for each point; later tables may preserve exact lookup, but do not restate the same point at equal prominence.

### Choose the composition
- Make the opening (first viewport, first video frame, whole fixed graphic) state the central work, relationship, or interaction immediately, without a header followed by setup.
- In the opening, expose the viewer's question and the strongest content, plus identity on websites and in product interfaces, with minimal mediation.
- The viewer remembers that central point, not merely the title or mood.
- Let the viewer's question and the shape of the content determine the composition.
- Before designing, name the obvious category layout and reject it unless the material earns it.
- Before coding, if several structures fit, privately compare two materially different ones (topology, density, content placement) and choose the clearest with the least mediation.

| Opening | What leads |
| --- | --- |
| Site content page | Main content and navigation together |
| Decisive conclusion | Answer and its decisive basis co-primary |
| Comparison | Alternatives on the same visual basis so the difference is seen without reconstructing it from prose |
| Trend or numbers | Relationship or exception first and exact records below |
| Interactive block | The block itself when exploring it is the main task, without a separate static version first |
| Short video | From rest to result |
| No supported decision | The strongest supported state, implication, limit, or open question, not an invented call to action |

- Choose geometry before components:

| Material | Visual variable |
| --- | --- |
| Magnitude or rank | Position or length on a common scale |
| Change over time | Horizontal order and aligned position |
| Composition | Proportion |
| Threshold or range | Distance from a boundary |
| Process or dependency | Connection and sequence |
| Qualitative alternatives | Aligned rows or deliberately contrasted columns |

- Use tables for precise lookup, prose for one conclusion, and charts only for relationships faster to understand visually.
- Do not default to bars.
- Compose the page as one field with one throughline and one focal relationship per reading moment or major section, not as separate components; give each focal object few supporting objects and enough open space.
- Vary density and quiet while keeping one visual grammar.
- Repeat only true peers.
- End with the resolved point, next action, or open question, then quiet sources and footer.
- Give every artifact one organizing move specific to its material, not transferable unchanged to an unrelated piece, that clarifies rather than decorates.
- Check with a squint test and a text-mask test (words blurred): dominant content or evidence, a stable reading path, identity, emphasis, grouping, and progression must remain clear. If every block has equal weight, redesign before coding.
- Scale expression to the job.
- Show ambition through precision on site pages, product interfaces, and articles.
- On landing openings, X visuals, and OG cards, commit to one dominant move in type scale, proportion, and placement; reduce or remove competing elements.
- Create presence through commitment, not effects.
- If too safe, strengthen one focal relationship through proportion, hierarchy, density, pacing, line breaks, or placement, and quiet the supporting content.
- If thin, improve selection, hierarchy, comparison, or explanation; leave unsupported gaps honest and never fill them with panels, borders, icons, color fields, decorative charts, or effects.

### Visual system
- Treat this section as the design authority for these artifacts.
- Use the accompanying CSS for exact tokens, type roles, states, controls, and primitives; use these instructions for composition, hierarchy, and when primitives apply.
- The following subsections are shared by every artifact.

#### Grid and alignment
- Treat the layout and alignment rules in this subsection and in canvas sections as strong defaults. Each project may define its own layout, column widths, and breakpoints in code and depart from defaults when content or task requires.
- Default outer grid: 12 columns desktop, 6 tablet, 4 mobile, with the spacing scale in Foundation values. Reading prose usually spans 6–7 desktop columns; tables, charts, diagrams, content grids, and major comparisons may use full width.
- Prefer shared edges, baselines, grid lines, or deliberate optical centers; allow deliberate asymmetry.
- Align equivalent roles across peer blocks; equivalent blocks usually share value positions and action alignment.
- Side-by-side blocks usually share a top, first baselines (including split headings and paragraphs), and row gap.
- Use the available width sensibly; avoid stranding content in a narrow track while columns remain empty. Keep gutters clear; if adjacent columns read as one line, widen gutters, shorten or rebalance, or stack.
- Let open space support the focal object; reflow accidental gaps from orphaned items or delayed content.
- Three true peers can form one row, with more width allowed for a more important item; avoid putting unequal items in equal cells.
- Rank or group unequal items, or give the more important item greater visual weight.
- On narrow screens, usually stack in logical reading order and give important items full width.

#### Typography and rhythm
| Font | Use |
| --- | --- |
| Geist (`--font-sans`) | UI and other text outside illustrations: prose, headings, labels, controls, tables, numbers, dates, counts, percentages, and durations |
| Geist Mono (`--font-mono`) | Only code, commands, paths, raw tokens, timestamps, short technical identifiers, and the chart and diagram elements in the Charts table; excludes labels inside illustrations and hand-drawn diagrams |
| Geist Mono within sentences or ordinary tables | Set only the identifier in Mono |
| Patrick Hand (`--font-illustration`) | Only labels inside illustrations and diagrams drawn in the illustration style; never UI text |

- Use published type roles and weight tokens; no arbitrary font sizes or numeric weights in CSS on any canvas. Landing pages and fixed graphics use the type specifications in their canvas section; otherwise use the scale in Foundation values.
- Roles:
  - `display` only for the single page-defining statement when scale is earned.
  - `title` for the normal page title.
  - `heading-24` for major section turns.
  - `heading-20` and `heading-16` for nested structure.
  - Lede for one short orientation passage.
  - Body for reading.
  - Label for compact names.
  - Caption and metadata only for subordinate context.
- Headings use defined heading weights; body is regular; use emphasis rarely. Use tabular numerals for aligned comparisons and changing numbers. Peers share role, size, weight, line-height, and numeric treatment regardless of string length or value.
- Keep body text at a comfortable size and line height; never shrink it to tiny muted copy to fit more in.
- Keep reading lines around 60–68 characters; rewrite rather than shrink.
- Separate paragraphs with space, not first-line indents.
- Inspect important line breaks; fix stranded words in large headings and ledes by changing copy or measure, not by shrinking.
- Show structure through distance: related items sit closer together.
- Prefer the spacing scale; a project may define a few justified exceptions in code.
- Choose one consistent distance per relationship: within a unit, between items, between groups, between sections.
  - Each level is usually at least 1.5 times the one below; use about four distances, rarely more than six.
  - Section breaks and spacing around same-level headings are usually consistent; peers match line for line.
- Usually put at least twice as much space above a heading as below it. Keep captions, sources, legends, helpers, and units closest to their object, usually with at least twice as much space after them as before.
- Use the leading in Foundation values; generally tighten leading as type grows. Container padding is usually at least its largest internal gap; first and last children add no outer margins.
- Prefer one owner per gap:
  - A published flow, stack, grid, or page-owned wrapper sets it; children add no competing margins.
  - In page-owned CSS, reset margins of grouped direct children.
  - Group related content in custom grid cells, and fix awkward transitions by repairing grouping or the spacing owner, not with one-off margins.
- Normal gaps:
  - Within groups `--space-2` to `--space-4`; between groups `--space-6` to `--space-8`; major sections `--space-8` to `--space-12`; `--space-16` only between substantial chapters.
  - These express relationships, not a universal stacking rule.
- Check vertical distances top to bottom: name the relationship behind each and fix two relationships sharing one distance.
  - Judge whole transitions; reduce large gaps, rebalance, or stack next to underfilled splits, short sections, or sparse final rows until the open space has a clear purpose.
- Hang the opening quotation mark of a pull quote or testimonial outside the text edge in its own inline element, pulled out by its own width so the first letter aligns with the following lines and attribution, using negative `margin-inline-start`.
- For the hanging quotation mark, start near 0.4em in Geist and confirm against the rendered face.
- Do not rely on `hanging-punctuation`.
- In graphics, keep the hanging opening quotation mark inside the outer margin.
- Keep the closing mark attached to the last word.

#### Color, surfaces, and boundaries
- Keep the UI, charts, and data in grayscale:
  - Black, white, and grays, with no accent color.
  - Show state, selection, and links with weight, underline, fill, border, or shape, and in product interfaces also with icons or text; underline grayscale links.
  - Do not color a recommendation, key number, or longer bar merely because it is favorable or important.
  - Use other colors only for hand-drawn illustrations and diagrams drawn in that style, plus syntax colors in code blocks.
- Use subtle, muted syntax colors in code blocks.
- Pages and product appearance settings follow the system light or dark theme, without a visible switcher.
- Choose and hold one theme for a fixed graphic or video based on where it will be seen; default OG cards and X visuals to light when the brief does not specify a theme.

- Use clearly rounded corners from one small, consistent set of radius tokens: `--radius-control` for controls, `--radius-surface` for surfaces, images, code blocks, cards, menus, dialogs, sheets, and diagram boxes.
- Chart marks are the exception: bars, columns, tracks, stacked segments, area fills, and legend swatches use `--radius-data` and no `rx` on every canvas; point marks may be circles.
- Keep pages normally as one continuous canvas.
- Add a surface or boundary only for selection, interaction, warning, contrast, or a real grouping that spacing cannot express.
- Do not card every section, item, feature, or comparison; avoid nested panels.
- Establish hierarchy through typography before surfaces or color; prefer spacing, alignment, typography, and changes in density before borders or boxes.
- Use quiet hairlines.
- Create a strong contrast field only with `.gr-band[data-tone="contrast"]`, which sets the correct nested text, border, control, and theme colors; do not recreate it in page CSS.
- Diagnose quantity separately from intensity. If busy, remove, combine, or reorder content; if loud, reduce competing scale, weight, borders, surfaces, and motion. Preserve one deliberate anchor; never flatten the page into neutral sameness.
- Reject decorative gradients, gradient text, glows, blobs, stripes, textures, decorative grid backgrounds, glass effects, paper simulations, colored side rails, ornamental shadows, and fake depth.
- The layout grid lines allowed behind a landing-page hero are the exception to the ban on decorative grid backgrounds.
- A labelled continuous data scale may use a grayscale gradient; illustrations use the hand-drawn line style in Article illustrations.

#### Data and evidence
- Encode values honestly.
- Put units, periods, populations, bases, material comparators, and caveats near the evidence they qualify.
- Start length encodings at zero unless a clearly marked range or delta view answers the question better.
- Show exact deltas on the same basis instead of cropping bars or hiding differences in nearly identical totals.
- Never use a bar track as a divider or ornament.
- Peer bars share one documented scale and encode value by length; do not repeat full-width bars that share no scale or encode no visible difference.
- If peer bars do not share one documented scale or do not encode value by length, use aligned text.
- When denominators differ, choose count or rate from the reader's question; never compare raw numerators on unequal bases.
- For rates, show count and base; for counts, explain why volume answers the question.
- Use aligned text or separate views if neither suffices.
- Lay out repeated horizontal bars together:
  - One shared label lane, one plot lane, and shared lanes for values and annotations.
  - All tracks start and end on the same grid lines; only fill length varies.
  - Use a parent grid, subgrid, or fixed shared tracks, never independent content-sized columns per row.
- Center value labels on bars. Center event markers and reference lines on the relevant bar or bin, writing the exact time or value in the label.
- Mark time-axis events with a thin dashed vertical line through the full plot, behind data, labelled at the top where no mark crosses it; do not use a tick or note under the axis.
- Mark thresholds or targets with a thin dashed horizontal line across the plot, labelled at one end.
- Use one 1px dashed neutral-gray style (4px on, 4px off) for all markers, reference rules, and event guides in a chart.
- Give an arrow between two values its own lane, centered on the numerals; set the first value flush right and the second flush left, with equal spacing in every row.
- Keep every label clear of marks, lines, brackets, and annotations, and legible in both themes.
- Captions state what to notice and what the chart does not establish.
- Give a primary-proof chart enough width, height, and contrast. Keep supporting evidence quieter but legible.

**Tables**

- Use semantic `<table>` elements with caption, head, body, optional foot, and `scope` on headers (`col`, `row`).
- Span the full width by default; put introductions above, and never strand a table beside a heading, note, or empty rail to fill a split grid.
- Give dense evidence enough width before choosing a split layout.
- A table with five or more columns, or whose headers wrap at normal desktop width, normally owns the full section.
- Never clip, truncate, or shrink headers to preserve a neighboring prose rail; move the introduction or simplify columns.
- Left-align text columns and their headers; right-align numeric columns, including those in tooltips, and their headers, including placeholders and totals, using `class="gr-numeric"` or `data-align="numeric"` on both `<th>` and `<td>`.
- Keep peer units and precision consistent; add no fake precision.
- Bottom-align only multi-line column headers. Body cells use `vertical-align: baseline`, aligned to the row's first text baseline, including wrapped cells; never vertically center or bottom-align body rows.
- Give row labels enough width for short labels to stay on one line; wrap necessary multi-line labels at word boundaries on the shared baseline; never wrap a short row label while sibling columns have unused width.
- Group repeated categories with semantic row groups, or separate tables if the category changes interpretation; keep a repeated category column only for row-level sorting or filtering.
- Use normal density for ordinary short tables, compact density for genuinely dense lookup. Highlight a recommended row only when supported by the source.
- Reorder columns around the lookup task before shrinking or wrapping. On mobile, simplify tables if reordering does not make them fit.
- Use qualitative comparisons for concise differences and comparison tables for exact row-by-row scanning. Peer columns share row starts and structure; if one needs a different structure, it is not a peer grid.

**Diagrams**

- Apply chart discipline; diagrams may use the illustration style.
- By default, place nodes on shared grid lines with equal gaps; route connectors horizontally and vertically with right-angle turns, never through nodes or labels.
- Diagrams in the hand-drawn illustration style follow the same layout and routing with imperfect sketchy lines.
- Nodes are rounded rectangles using the shared radius; decisions may be diamonds. Encode importance by weight: heaviest main path, lighter or dashed secondary paths.
- Use one arrowhead: a solid triangle about 3× the stroke width wide and 4× long. End the line at the base of the head; touch the tip to the target edge. Place labels beside connectors with clear space, never on them.
- Set node, group, and connector labels to the chart typography scale at 12/16px or 13/20px; never scale diagram text to page-heading sizes.

#### Charts
- Make all charts in an artifact look and behave as one set, with the same controls, typography, gray roles, and interactions.

| Element | Style |
| --- | --- |
| Chart titles and descriptions | 16/20px Geist Mono, weight 500 (16/24px regular in cards); primary title, secondary description, no gap between them |
| Subchart or panel headings, legends, tooltips, horizontal-stack row labels, axis titles, values in chart data tables | 13/20px Geist Mono |
| Panel headings with descriptions | Weight 500 and primary text |
| Standalone panel headings, axis titles, inactive legend or tooltip labels | Regular and secondary text |
| Axis ticks, direct labels, endpoint readings, short plot or diagram annotations | 12/16px Geist Mono; secondary text by default, weight 500 or primary text for emphasized values |
| Captions and longer prose notes | 14/20px Geist, secondary text, centered below plot or legend, max 640px; empty captions reserve no space |

- Left-align titles and descriptions to the containing prose width even when the plot breaks out; omit separate date eyebrows and source bylines.
- Use up to three series:
  - `--text` strongest, `--text-muted` middle, `--border-strong` lightest.
  - The same tokens flip automatically in dark theme.
  - Keep recurring series on the same token across marks, swatches, labels, tooltips, and all charts in a set.
- Give the decisive series, exception, or threshold the strongest emphasis in both themes: `--text` with a thicker line or heavier label.
- Use the ramp in order for ordered bins or grouped values and label which end is larger; reserve `--fill` for pooled categories.
- Separate adjacent filled segments with a thin background-colored gap; vary line patterns or point shapes when lines are close.
- Give hard-to-see marks a darker outline or a label.
- Split more than three series into small charts or group minor series under a named group.
- Draw axes and frames as 1px neutral hairlines, gridlines as subtle alpha hairlines, inspection cursors as 1px dashed neutral gray. Keep chart text on text tokens, never lighter series grays; verify at least 4.5:1 contrast in both themes.
- Center legend rows below the plot, 12px between items and 6px between swatch and label.
- Prefer direct labels to legends by default, but use legends for grouped and stacked columns, horizontal stacks, and waffles; use direct labels only for line, slope, scatter, and flow charts.
- Distinguish selectable series legends from descriptive threshold scales; match line swatches to plotted gray and dash pattern.
- Show full direct labels and values by wrapping and reserving room, never truncating with ellipses; resolve collisions near marks. Add axis titles only when units or meaning are unclear; omit vertical gridlines on horizontal stacks.
- For two or three small multiples, share one title, legend, caption, and data disclosure; align plot starts, panel headers, and gutters.
- Use equivalent scales for direct comparison; if domains differ, show every panel's scale and note it in the caption.
- Show missing or unobserved data as gaps in lines, dashed or empty cells in grids and waffles, and dashes in readouts and tables. Preserve explicit zeroes, denominators, and source precision; never substitute zero or normalize away missing coverage.
- Add a point callout, horizontal benchmark rule, or vertical event guide only to attach a short note (up to about 100 characters, start with at most six per chart) to a specific mark or event.
- Put overall takeaways and methodology in title, prose, or caption.
- Never rescale axes for annotations.
- Anchor annotations to their marks' actual geometry: the datum on lines, center of a bar's free end on grouped columns, center of a segment's top edge on stacked columns (showing the segment value).
- Show annotation text without halos or filled boxes; if tight, show a compact value or marker and expose full wording in inspection and an accessible list.

| Chart | Encoding |
| --- | --- |
| Histograms | Adjacent equal-width bins for counts, or density when intervals differ; state interval boundaries and units in readouts |
| Waffles | Equal 10×10 grids, filled left to right and top to bottom by largest remainder; explicit denominators; dashed cells for unavailable remainders |
| Paired price charts and ratio bars | Log scales for positive prices or baseline multiples (2× and 0.5× mirror each other around 1×), with fixed baselines and connectors |
| Stacked areas | True denominators; exact observed knots with bounded monotone cubic interpolation, or linear segments for steps |
| Mirrored areas | Same as stacked areas; separate mirrored halves around a shared 0% rule and explain that each half uses its own population total |
| Heatmaps and heat tables | Explicit labeled thresholds on the gray ramp, or per-column shading for different units, with light text on cells darker than halfway; dashed outlines for missing cells |

- Fit tooltips to content up to plot width; wrap titles and labels without truncating values; reserve the same indicator column in every row.
- Hover previews a reading and clears on leave; touch or pen tap persists until an outside tap or Escape; canceled touch gestures clear without blocking scrolling.
- Escape dismisses every visible readout without requiring plot focus; pointer jitter after Escape must not reopen it.
- Legend hover or focus previews a series; activation pins it; leaving a preview restores the prior pinned state.
- Make category hit targets continuous without dead zones, aligned with final geometry; hover must not resize bars, move labels, or alter apparent measurements.
- Give each plot one tab stop; support arrow keys (directional on grids), Home, End, Escape, and visible focus. Announce readings on keyboard navigation only. Pair every chart with an accessible data table or disclosure.
- Derive SVG coordinates from the plot container's actual size; do not stretch SVGs or size from the viewport. On mobile, redraw simple charts; let wide charts that cannot reflow scroll inside a keyboard-focusable container.
- Reveal charts once on entry; show the complete chart immediately in print and static export.
- When switching data views, update title, units, caption, legend, table, and exact readings together; keep axes and series grays stable when units match.
- Use short soft transitions (about 150–180ms fades, 240ms geometry); do not animate layout per frame or tween across categorical colors or missing values.
- Export static PNG at the selected aspect ratio (16:9 default; 4:3 or 1:1) without letterboxing or border.
- Keep title, selected view label, axes, legends, inline annotations, and caption.
- Omit tooltips, hover emphasis, controls, scroll reveals, and data disclosures.

#### Interactive blocks
- Use interactive blocks to explain one idea by letting the reader play with it, not as decoration. If a block needs instructions, simplify it.
- Show a meaningful default state immediately. Update dependent parts together from one state model, then format for display.
- Place the block in the reading column, or use full content width when needed.
- Use native controls with visible labels, helpers only when needed, clear units, and visible focus. A field keeps its linked `label.gr-label` and any `gr-helper` outside the bordered control. Support Tab, arrow keys, Enter, and Space as expected.
- Preserve invalid entries and the last valid state rather than clamping or defaulting silently.
- On mobile, keep the block within screen width.

#### Motion and memorable micro-interactions
- Default to stillness. Use soft, smooth motion with gentle easing and no abrupt starts or stops only to explain a state change, preserve continuity, confirm an action, or give a memorable response.
- Never add auto-scrolling marquees, simulated typing cursors, decorative pulsing status indicators, parallax, cinematic transitions, sound, or spectacle.
- Do not gate reading behind animation, reveal every section on scroll, or move imagery on hover for decoration.
- Keep the base experience complete without motion. With reduced motion, show charts and interactive blocks in their end state immediately; elsewhere show the end state or use a simple fade. Never use bounce.
- Keep persistent elements in place between states; move them to new positions instead of fading them out and in.
- Reserve space for images, fonts, and dynamic content; animate transform and opacity, not layout, except for text fields growing with their content and chart geometry changing between data views.

- Use the general motion tokens in Foundation values; for direct manipulation, use a spring.

- Use memorable micro-interactions as part of the minimal design, in response to hover and cursor position, clicks and taps, drag and swipe, scroll, typing and input, and loading, success, empty, error, and 404 states.
- Make micro-interactions responsive (follow the input immediately), physical (stretch, tilt, settle, snap, retain momentum), continuous (one element morphs into its next state), short, and detailed.
- Keep micro-interactions restrained: one clear response per action, quiet on frequent actions and slightly more playful on rare ones.
- Feedback starts instantly and finishes quickly.
- Hidden responses may reward curiosity, but nothing important depends on finding them.
- Use these micro-interaction patterns:
  - A control grows into what it opens and returns.
  - Copy becomes "Copied" in place.
  - Cards tilt slightly toward the cursor.
  - Dragged items have weight and snap on release.
  - Grouped tooltips glide between items.
  - Text fields grow with their content.
  - Numbers and labels animate between values.
  - Empty, loading, and 404 states have a small playful moment.
- Never block, delay, interrupt, or slow the user or the page, and never cause layout shifts. Express any meaning in text or state as well.

#### Media and icons
- Use real screenshots, photos, diagrams, or recordings only as evidence or to materially improve understanding. Never add stock imagery, decorative filler illustrations, abstract shapes, fake product screenshots, or mandatory hero media.
- Do not use icons as decoration or place them in icon tiles. Prefer text labels unless an established icon makes an action materially faster to recognize. Use Phosphor as the icon set, in the Light weight by default (Thin for large decorative sizes), one consistent weight per view.

- Keep original images untouched and maximum image quality.
- Generate sizes once at high quality: sharp on 2x and 3x screens, never upscaled, lossless where compression would show (screenshots, UI).
- Prefer SVG for scalable artwork such as diagrams and icons; use PNG when raster is required.
- Do not recompress GIFs and videos beyond what smooth playback needs.
- Give every image explicit dimensions.
- If no visual is supplied, show the work itself from supplied facts, such as the real command, a diff, a screenshot, or a diagram in the illustration style.
- On pages and app screens, pad non-bleed media (images, videos, charts, diagrams, illustrations) by 24px block and inline on desktop and 16px on mobile when the media owns its frame; leave full-bleed media unpadded.
- Fixed graphics use their own margins.
- Within framed media and charts: 8px from title block to view controls, 20px from header to plot or visual, 12px on either side of a legend, 16px from visual to caption when there is no legend.

#### Text
- Write editorial content in the author or project's voice; use "we" for shared work. Product text tells the user shortly and directly what is happening and what they can do.
- Be warm and personal, as with a curious colleague; address the reader directly now and then. Use mostly short to medium sentences in plain words, with an occasional short sentence for emphasis and short paragraphs, often one to three sentences.
- Explain technical or design ideas through everyday comparisons and concrete examples from the real product; show a specific case, then why it matters to the user.
- Use light, kind humor (asides, playful remarks, self-correction) rarely. Be honest about effort, limits, and trade-offs; credit people whose work or ideas helped. Speak simply about craft and how people feel using something.
- Start by saying what the thing is and why the text exists; in an article, do this in the title and first paragraph. Group text around a few named ideas and show each through examples. End on the point that matters, not a summary list.
- Use sentence case for all headings, labels, buttons, and other interface and graphic text; never use all-caps labels.
- Preserve exact product capitalization, code, and the original wording and casing of source data and accessible text.
- Headings say what the section is about.
- Titles say what happened, what changes, or what decision is needed, not the genre.
- Keep interface text short; name actions and buttons with a verb and, when needed, its object.
- Use concrete nouns and active verbs.
- No rhetorical questions as hooks, exclamation marks in interface text, "not X, but Y" constructions, rebuttal rhythms, em dashes, synthetic symmetry, repetitive cadence, generic praise, or internal authoring language.
- Do not use hype words: seamless, effortless, powerful, robust, blazing, supercharge, unleash, revolutionize, game-changing, cutting-edge, next-generation, world-class, best-in-class.
- Use numerals, comma separators from four digits, the Oxford comma, and curly quotes. Keep layouts and text flexible for translation.

### Apply the canvas

#### Site content pages
- Help people find information. In-page editing controls must not change the public layout. Give public pages and shareable items stable links and, where useful, their own OG image.
- Show active filters and sorting and, where useful, the number of visible results.

#### Product interfaces
- Make the current task, its content, and the main action clear at a glance. Define product navigation in code; use thin `--border` borders.
- **Navigation.**
  - Use familiar platform patterns: sidebar or top bar on desktop, tabs or bottom bar on mobile, clear back action for deeper screens.
  - Keep few main destinations with plain labels; mark the current location with weight or fill using `--fill` and weight, and `aria-current` on the web.
  - Use links for navigation and buttons for actions.
  - Preserve place, filters, and scroll position on return.

| Button | Use | Appearance |
| --- | --- | --- |
| Primary | Main action of the view | Solid `--text` with `--background` text |
| Secondary | Supporting actions | `--background` or `--background-subtle` with `--border` border |
| Quiet | Frequent or low-emphasis actions, toolbars, rows | Text or icon only, `--fill` on hover or press |

- Usually show one primary button per view; an open dialog counts as its own view. Give icon-only buttons an accessible name and a tooltip.
- Provide hover, pressed, focus, disabled, and loading states; loading buttons keep their width and prevent repeated submission. Name destructive actions clearly; confirm only irreversible ones, otherwise prefer undo.
- **Forms.**
  - Give every input a persistent visible label linked to it; never use placeholders as labels.
  - Prefer a single column; group related fields; put optional fields after required ones or mark them optional.
  - Use native controls where possible, with suitable input types and autocomplete, especially on mobile.
- Validate on leaving a field or submitting, not on every keystroke; on mobile, validate no later than submission.
- Show errors next to the field with `gr-error`, link via `aria-describedby`, and mark the field `aria-invalid`; on failed submission, focus the first invalid field or a short error summary.
- **Lists and tables.**
  - Use lists for browsing and tables for comparing values across columns.
  - Keep rows consistent, and separate rows with spacing or subtle hairlines rather than cards.
  - Make whole rows or items easy to open without nesting interactive controls.
- Give long lists search, filters, sorting, and pagination or incremental loading; keep selection and bulk actions clear. On narrow screens, product tables may instead show the most important columns or turn rows into readable list items.
- **Menus and popovers.**
  - Open from the owning control and keep within the viewport, using `--background` and `--border`.
  - Use menus for short action lists, popovers for small content or a few controls.
  - Support arrow keys; close on Escape or outside click and return focus to the trigger.
  - Keep tooltips short; never put essential information only in a hover tooltip.
- **Dialogs and sheets.**
  - Use a dialog only for a focused or interrupting decision, a sheet for related details or tasks needing surrounding context.
  - Give dialogs a clear title, short content, and an easily reached primary action.
  - Use native `<dialog>` or an equivalent; trap focus in modals, support Escape and a visible close control, and return focus to the trigger.
  - Avoid stacking modals.
- **Feedback.**
  - Show saving, saved, syncing, and progress as inline status next to the content.
  - Use toasts for short nonessential confirmations or undo, one at a time where possible; pause them on hover or focus and keep them clear of primary controls and safe areas.
  - Keep important warnings and errors visible inline until resolved; never show an actionable error only in a disappearing toast.
- **Empty and loading.**
  - In an empty state, say in one sentence what will appear and offer the action that fills it; distinguish first emptiness from no search or filter results.
  - For loading, reserve space with a quiet placeholder; show nothing extra for quick responses and progress for longer ones.
- **Error and offline.**
  - Across artifacts, for errors, say what happened and how to recover, keep existing work, and offer retry when helpful.
  - Offline, say the connection is lost, keep local content usable, preserve unsent changes, and show when syncing resumes.
- **Success and disabled.**
  - Confirm success in place with a small change; do not interrupt frequent successful actions.
  - Make disabled controls visibly inactive with readable labels and explain why if unclear; prefer enabling the action and explaining the problem to disabling without explanation.
- **Density.**
  - Use comfortable density for reading, browsing, forms, and touch; compact density only for scanning or working with many items, such as data tables and tool lists.
  - Keep density consistent within an area and build both from spacing tokens.
- **Keyboard and touch.**
  - Make every action across all artifacts available by keyboard in logical order and by touch, never by hover alone; show visible focus with a 2px `--text` ring.
  - Shortcuts are only additions.
  - Controls are at least 24×24px for pointers and at least 44×44px on touch and coarse pointers, with enough spacing between targets.
- **Mobile.** Put frequent actions within easy reach, often near the bottom; keep bottom navigation to a few destinations. Use bottom sheets, dismissible by dragging, for short choices, filters, and menus.
- Respect safe areas around notches, status bars, home indicators, and system bars; keep content and controls usable with the on-screen keyboard open.
- Gestures follow the finger and settle softly; never block normal scrolling unexpectedly, and provide a visible control for every gesture-only action.
- Respect platform back navigation.
- **Settings.** Group by user task with sensible defaults. Apply simple changes immediately and show they were saved; use explicit save only for interdependent changes. Describe settings plainly and separate destructive or account-level actions.
- **Onboarding.** Let people start immediately, using sensible defaults and helpful empty states instead of long tours. Ask for information or permissions only when needed and explain why then. Keep first-run steps minimal and skippable.

#### Articles
- Use a narrow reading column with plenty of space around it. Give enough context to follow the argument without a speaker.
- Use quiet, compact sans-serif text with comfortable line spacing. Headings are only slightly larger than body text and stand out by weight and generous space above. Separate sections with space or a very faint horizontal line.
- Main text is dark (light in dark theme); dates, captions, and secondary details are muted.
- Put code blocks on a very pale, softly rounded surface aligned with the text, with a small copy control; keep inline code small and quiet.
- Align images with the column, often on a pale, softly rounded surface, with a small muted caption below; keep each figure with its caption.
- Use simple lists with indented muted markers and asides marked by a thin vertical line. Keep interactions subtle: small hover changes, copying code, occasional interactive illustrations.
- Preserve approved copy verbatim, including punctuation, across versions of the same article.

#### Landing pages
- Prove what the product does and make the next action obvious. Create energy through scale, proof, and the product itself, never through adjectives or effects.
- Show the headline, one supporting paragraph, and the primary action without scrolling at 1440×900 and 390×844; a hero visual must not take the action's height.
- Headline: make unmistakable what the product does or changes for the visitor, in about eight words or fewer.
- Put one proof in the first viewport, in or directly under the hero: the real command, a product view, or the strongest sourced number.
- Usually place text and main action beside the real product or demo; on mobile, usually text and action first, then product. Avoid leaving half the first viewport empty without a compositional reason.
- Show one primary and at most one secondary action per view, as rounded buttons; make them 40px tall in the hero and 36px elsewhere on pointer devices.
- Use labels from the brief.
- Repeat the same pair once in a closing section.
- Mark external links with ↗.
- Keep navigation simple, with product identity and a few links; use a quiet footer.
- Scale: hero headline 64px desktop, 40px mobile, line-height 1, heading weight, -0.06em tracking; section headings 48–56px desktop, 32px mobile; hero paragraph 18–20px secondary text; body 16px; a lone proof number may be 64–110px.
- Default layout:
  - Content up to 1400px, 24px side margins, the default 12/6/4 grid, 24px gutters; section padding 96–120px desktop, 64px mobile.
  - Separate sections with space or one hairline, not alternating bands.
  - Show peer features as a hairline-divided grid without cards, or as rows; give the most important feature more width.
- Use only the live product, real screenshots, demos, and verified numbers as landing-page proof.
- Show each number's unit, population, and period on the adjacent line.
- The hero may preview one number explained later.
- Keep required caveats at readable size, never only in footnotes.
- Quote people exactly with attribution; show others' logos only when supplied and approved, in grayscale.
- Allowed here: an occasional label above a section heading only when it adds information the heading lacks and never on every section; a hairline fading at its ends; layout grid lines behind a hero.

#### X visuals and short videos
- Show one interaction per clip: clear hover, press, and result states with readable holds; reset every state cleanly.
- Typical scene: light plain background, static centered camera, one component, and a cursor that moves in and interacts. Recorded demo motion, unlike interactive feedback, is very smooth and unhurried.
- Render short UI demo videos from code frame by frame, captured in 4K and downscaled to Full HD. Static visuals follow Fixed graphics unless the brief says otherwise.

- Use 16:9 (1600×900) or 1:1 (1080×1080) for X posts; keep videos to 60 seconds or less.

#### Fixed graphics: OG cards and link previews
- Carry one message that is complete at thumbnail size: a headline, a title with one short detail or image, a number with its label, or a quote with its attribution.
  - Make a second graphic for a second idea.
  - A link preview may include one recognizable detail from a real product image.
  - Keep the message readable at the smallest placement without tiny interface text.
- Use the requested pixel size; default link previews to 1200×630. Keep all content inside a margin of about 5% of the width (60–64px at 1200).
- At 1200px wide:
  - Headline 64–96px, the largest size fitting in three lines or fewer, line-height 0.95–1.05, -0.06em tracking, heading weight or up to 600 for thumbnails; balance lines and avoid a single word on the last line.
  - Secondary line 28–40px; nothing below 24px; a lone number may fill up to half the height at -0.02em.
  - Scale sizes with canvas width.
- Use one solid background: white, `#FAFAFA`, `#171717`, or black, with primary text for that background. No photography of people. Any illustration or diagram follows the illustration style and conveys an idea.
- Left-align. Anchor the message at the bottom margin or place it in the upper part. On type-only graphics, span most of the width; enlarge type if it uses less than half. On square or tall canvases, fill the height.
- Graphics made together share background, margin ratio, placement, and type roles across dimensions. For captured HTML, build each graphic as a fixed frame at its exact pixel size.

#### Article illustrations
- Let the surrounding headline carry the announcement; show the state, sequence, or comparison that explains it.
- For conditional changes, show the trigger and what happens when the condition fails.
- Use a diagram when the source describes behavior without a screenshot.
- Use one constant style for all illustrations:
  - Friendly ink drawings: a thin, slightly imperfect hand-drawn line in the theme text color, light hatching for shade, lots of open space.
  - Color appears only as small flat fills on key objects (the thing being made or checked), never on characters or backgrounds.
  - Recurring characters: a small round robot with eyes and an antenna stands for an agent; a simple faceless figure stands for a person. Show them doing the step the illustration explains.
  - Reference samples: `illustration-samples/v6-ink/`.
  - Use the warm P1 illustration palette from Foundation values, selecting the colors for the light or dark theme.
  - Use only `--coral`, `--peach`, `--sage`, `--sky`, and `--lilac`, plus the theme text color for ink and the theme background. Never invent, mix, or tint other colors; if a new color seems needed, stop and ask.
  - Use the palette as thin strokes and small flat fills; keep most of the drawing in line.

- Keep diagrams readable with few labels next to what they name.
- Check what the article already supplies; omit duplicate titles, borders, and padding. Size the figure for the article column and check it at the narrowest reading width, including mobile.

### Inspect and revise privately
- Render the actual result when tooling exists, at shipping size:
  - Pages and app screens at desktop and mobile widths in both themes.
  - Charts in wide, article, and mobile layouts.
  - Every video at its frame size.
  - Every graphic at its pixel size and at one third scale, checking that the message reads and word spaces stay open.
  - Inspect the first viewport, full page, both themes, and responsive reflow.
  - Do not expose an evaluation matrix or critique unless asked.
- Review in this order:
  - First read; canvas fit; language; composition; typography; evidence; restraint; themes and reflow; speed and micro-interactions; trust and access.
  - Check every relevant shared rule, canvas rule, and accessibility rule against the rendered result, and confirm that:

  1. Light and dark themes have equivalent hierarchy and contrast; the page recomposes without overflow or character-level wrapping.
  2. Any surface, border, pill, icon, label, color, paragraph, or section that can go without losing meaning, affordance, or rhythm is removed.

- Fix the highest-impact systemic defect, render again, and repeat until no known material visual or usability issue remains. Keep this work internal; deliver the implementation, not a score, process diary, comparison log, or self-critique.

## Reject generated-design reflexes
- Do not ship:
  - Tracked eyebrows, kickers, or overlines, or decorative numbered section labels.
  - A generic centered hero followed by a card grid.
  - Repeated metric boxes when one composed relationship is clearer.
  - Badges, pills, or capsules for status announcements, ordinary metadata, chart annotations, or editorial labels.
  - Borders repairing weak hierarchy.
  - A dark rounded rectangle around every chart or interactive block.
  - Oversized icons.
  - A narrow table floating in a wide section or a wide table compressed into broken words.
  - Identical section silhouettes across unrelated questions.
  - A headline over a row of equal boxes repeated across sections.
  - Authoring-process narration (keep concise interpretive captions stating a takeaway or limitation).
  - Print-only UI.
  - Named or linked design references in deliverables (describe the qualities instead).
  - Redundant visualizations.
  - Decorative marks.
- Do not let a product interface put promotion ahead of the user's task.
- When you catch one of these, rewrite the element so it is no longer needed; do not shrink, mute, or restyle it.
- Do not compensate with a sterile anti-design template of merely black, white, thin rules, and large empty margins.
- Restraint is precise hierarchy, excellent typography, clear content, deliberate alignment and tension, and small memorable responses.

## Foundation values
- Use these values when the stylesheet cannot load and for page-owned sizes named by a canvas section. In CSS, use the corresponding published tokens. Never mix them with another palette or scale.

| Foundation | Value |
| --- | --- |
| Type families | Geist, Geist Mono, and Patrick Hand, on Google Fonts; fall back to system sans-serif, monospace, and cursive, respectively |
| Weights | Regular 400 for body, 450 for headings, 500 for labels and emphasis, 600 sparingly |
| Heading scale (size/line-height, px) | 72/72, 64/64, 56/56, 48/56, 40/48, 32/40, 24/32, 20/26, 16/24 |
| Tracking | -0.06em from 40px to 96px; -0.04em at 32 and 24px; -0.02em below; -0.02em to -0.04em above 96px and for large numerals at any size |
| Text scale | 20/36 and 18/28 hero and lede; 16/24 body; 14/20 compact; 13/18 labels and metadata |
| Colors | Every color token and its light and dark value is in Color tokens below; use no other colors |
| Spacing | 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, then 96 and 120 for section margins |
| Motion | `--duration-fast` 150ms; `--duration-base` 250ms; `--duration-slow` 400ms; `--easing-default` `cubic-bezier(0.22, 1, 0.36, 1)` |
| Shape | Rounded corners: `--radius-control` 12px; `--radius-surface` 16px; `--radius-data` 0 for chart marks; hairlines 1px. |

### Color tokens

Seven grays and five colors; use only these values. Inverted blocks and the primary button swap the theme: `--text` becomes the background and `--background` the text. Show selection with `--fill` plus weight; show errors in `--text` with an icon and message, never red. Never invent, mix, or tint colors; if a new color seems needed, stop and ask.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--background` | Page background | `#FFFFFF` | `#000000` |
| `--background-subtle` | Code blocks, image frames, secondary panels | `#FAFAFA` | `#0A0A0A` |
| `--fill` | Hover, press, selected items, bar tracks | `#F2F2F2` | `#1A1A1A` |
| `--border` | Hairlines, inputs, cards, dividers, gridlines | `#EAEAEA` | `#2E2E2E` |
| `--border-strong` | Hover and emphasized borders, light chart series | `#C9C9C9` | `#454545` |
| `--text-muted` | Secondary text, captions, dates, code comments, chart markers | `#4D4D4D` | `#A1A1A1` |
| `--text` | Main text, ink in illustrations, focus ring, errors, primary button, strongest chart series | `#171717` | `#EDEDED` |
| `--coral` | Illustrations | `#D9604E` | `#F08C7A` |
| `--peach` | Illustrations; code numbers | `#C47A2E` | `#F2B36E` |
| `--sage` | Illustrations; code strings | `#5E9159` | `#93C08C` |
| `--sky` | Illustrations; code functions | `#3F86BE` | `#7FB6E3` |
| `--lilac` | Illustrations; code keywords | `#8C6CBE` | `#B79BE0` |

## Use the published CSS API
- Put `.gr-root` on the root of every HTML artifact for tokens, themes, and primitives. Each project defines its layouts in code with published classes and `gr-custom-*`. Use semantic HTML and only the primitives the material earns.
- Leave `data-theme` off pages; set `data-theme="light"` or `data-theme="dark"` only for fixed graphics or exported videos.

| Group | Classes by purpose |
| --- | --- |
| Shell and layout | Root and navigation: `gr-root`, `gr-skip-link`, `gr-identity`, `gr-nav`, `gr-controls`, `gr-footer`; Container: `gr-shell`; Grid: `gr-grid`, `gr-grid-item`, `gr-span-wide`, `gr-span-full`; Opening: `gr-opening`, `gr-opening-claim`, `gr-opening-proof`, `gr-opening-context`; Sections and grouping: `gr-section`, `gr-chapter`, `gr-reading`, `gr-flow`, `gr-stack`, `gr-cluster`, `gr-split`, `gr-band`, `gr-figure`; Column spans: `gr-span-4`, `gr-span-5`, `gr-span-6`, `gr-span-7`, `gr-span-8`, `gr-span-12` |
| Type and evidence | Headings: `gr-title`, `gr-display`, `gr-heading-24`, `gr-heading-20`, `gr-heading-16`; Text: `gr-lede`, `gr-label`, `gr-meta`, `gr-caption`, `gr-mono`, `gr-numeric`, `gr-link`, `gr-visually-hidden`, `gr-note`, `gr-sources`; Statistics: `gr-stat-strip`, `gr-stat`, `gr-stat-label`, `gr-stat-value`, `gr-stat-detail`; Comparisons and changes: `gr-comparison`, `gr-change`, `gr-change-before`, `gr-change-after`, `gr-change-arrow`; Tables: `gr-table-wrap`, `gr-table`; Charts: `gr-chart`, `gr-chart-header`, `gr-chart-viewport`, `gr-legend`; Bar charts: `gr-bar-comparison`, `gr-bar-list`, `gr-bar`, `gr-bar-label`, `gr-bar-value`, `gr-bar-track`, `gr-bar-fill` |
| Interactive blocks | Block: `gr-interactive`; Controls: `gr-control-group`, `gr-field`; Feedback: `gr-helper`, `gr-error`, `gr-status` |
| Product interfaces | Buttons: `gr-button`, `gr-button-primary`, `gr-button-secondary`, `gr-button-quiet`; Lists: `gr-list`, `gr-list-item`; Overlays: `gr-menu`, `gr-popover`, `gr-tooltip`, `gr-dialog`, `gr-sheet`; Feedback and states: `gr-toast`, `gr-message`, `gr-empty`, `gr-skeleton` |
| Visualization | Axes and grid: `gr-chart-axis`, `gr-chart-gridline`; Series and points: `gr-series-stroke`, `gr-series-fill`, `gr-data-point`; Labels and annotations: `gr-chart-direct-label`, `gr-chart-value`, `gr-chart-annotation`, `gr-chart-annotation-line`; Series shades: `gr-series-1` through `gr-series-3` |

- Use primitives according to their semantic names and exact public child names; do not invent synonyms (such as `gr-stat-note` for `gr-stat-detail`). Do not interpose decorative wrappers or restyle foundation controls.

| Parent | Contents |
| --- | --- |
| `.gr-stat-strip` | Peer `.gr-stat` blocks with `gr-stat-label`, `gr-stat-value`, and optional `gr-stat-detail` |
| `.gr-table-wrap` | Directly one semantic `table.gr-table` |
| `figure.gr-chart` | Its header, focusable viewport with inline SVG, caption, and optional legend |
| `.gr-interactive` | Directly its controls and output |
| `.gr-change` | `.gr-change-before`, `.gr-change-arrow`, and `.gr-change-after` |

- Only listed names are public API.
- If none fits, use semantic HTML plus a page-owned `gr-custom-*` (local layout geometry only) or `gr-viz-*` (non-text visualization marks only, never SVG text).
- Never inspect CSS for internal selectors, guess a class, or extrapolate a name.
- Combine `gr-series-fill` or `gr-series-stroke` with a numbered series class; never synthesize names such as `gr-series-fill-1`.

Use `gr-` to prefix CSS classes; CSS custom-property tokens have no namespace prefix. Page-owned CSS may read only these public token families.

| Token family | Tokens |
| --- | --- |
| Grays | `--background`, `--background-subtle`, `--fill`, `--border`, `--border-strong`, `--text-muted`, `--text` |
| Colors | `--coral`, `--peach`, `--sage`, `--sky`, `--lilac` |
| Rhythm and shape | `--space-1`, `--space-2`, `--space-3`, `--space-4`, `--space-5`, `--space-6`, `--space-8`, `--space-10`, `--space-12`, `--space-16`, `--radius-control`, `--radius-surface`, `--radius-data` |
| Fonts | `--font-sans`, `--font-mono`, `--font-illustration` |
| Type size | `--type-display`, `--type-page-title`, `--type-title`, `--type-section`, `--type-subsection`, `--type-lede`, `--type-body`, `--type-compact`, `--type-label`, `--type-metadata` |
| Type weight and leading | `--weight-regular`, `--weight-heading`, `--weight-medium`, `--weight-semibold`, `--leading-body`, `--leading-compact`, `--leading-caption`, `--leading-display`, `--leading-page-title`, `--leading-title`, `--leading-section`, `--leading-subsection`, `--leading-lede` |
| Motion | `--duration-fast`, `--duration-base`, `--duration-slow`, `--easing-default` |

- Use exact names with `var()`.
- Never invent, alias, or redeclare a token outside the central token file; in CSS, use published tokens instead of hardcoded values.
- Prefer `currentColor`, `inherit`, or `transparent` when a custom mark needs no distinct semantic role.
- Every custom `font-weight` uses a published weight token.

## Accessibility and responsive behavior
- On the web, use landmarks, one descriptive `h1`, ordered headings, a skip link, native controls, semantic tables, figures and captions, accessible names, visible focus, and text alternatives.
- Announce important changes across interactive blocks and product interfaces through one concise polite live status (`gr-status` with `role="status"` on the web) without moving focus.
- Meet WCAG AA in both themes; never rely on color to convey meaning, and make illustrations and code understandable without it.
- Keep pages usable in both themes and across desktop and narrow screens.
- Treat DOM source order as reading order.
- Do not conceal page overflow. Give grid and flex children `min-width: 0`; reflow before shrinking. Preserve readable type and control sizes.
- Short comparisons may stack.
- On narrow screens, after reordering or simplifying, a table, code block, or command that cannot reflow scrolls inside its own keyboard-focusable container with content intact.
- Neither the page nor a parent clips it, and the page never scrolls sideways.
- Give code blocks `max-width: 100%` and `overflow-x: auto`.
- Supply every illustration with a text alternative conveying the same relationship. Videos and graphics keep real text in reading order, sufficient contrast for their fixed theme, and an accessible data table or disclosure for every chart.
- Aim for good design judgment, not decoration.
