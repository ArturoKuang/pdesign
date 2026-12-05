# Data Visualization, Custom SVG & Interactive Controls (`pdesign-canvas`)

Load on demand when a Page includes charts, diagrams, custom SVGs, or interactive analytical filters.

## 1. Chart-Type Selection (Cut Extra Charts Over Cramming)

| Analytical Question | Preferred Visual | Guardrail |
|---|---|---|
| Category comparison | Horizontal Bars / Columns | Sort by value unless ordinal; direct value labels |
| Change over time | Line Chart | Clear time axis; avoid dual Y-axes |
| Two continuous measures | Scatter Plot | Label outliers directly; show trend only if meaningful |
| Parts of a whole | Stacked Bar or Donut/Pie | **3–4 categories max**; fold remainder into gray `"Other"` |
| Density / schedule | Heatmap / Calendar View | Single-hue sequential ramp + explicit min/max legend |
| Tradeoffs / set overlap | 2×2 Matrix / Venn | Short quadrant/set labels; `<= 12` plotted points |
| Flows / pipelines / orgs | Directed Diagram (SVG) | Layered/orthogonal flow; zero overlapping connectors |

Cut redundant KPI tiles or secondary charts rather than adding a fifth visual.

## 2. Bounded Data-Color Discipline

- Keep all body copy, axis labels, and chrome in neutral semantic ink (`>= 4.5:1` contrast).
- Apply chromatic color **only** to data marks using a bounded token sequence (3–4 distinct colorblind-safe hues, e.g. `--viz-1`..`--viz-4`, plus neutral `--viz-other` gray for `"Other"`).
- Meet `>= 3:1` non-text contrast for bars, strokes, and markers against the surface in both Light and Dark themes.
- Honor user-specified palettes by overriding page-level semantic tokens—never scattering raw hex values inline.

## 3. Custom SVG Craft & Accessibility

Use custom inline SVG when data or diagrams need shape beyond standard bars/lines:
- **Responsive geometry:** Size by `viewBox` with `width: 100%; height: auto`—never fixed pixel widths that overflow at `360px`.
- **Clean scaffolding:** `~6` axis ticks max, `1px` hairline gridlines in muted border token, `font-variant-numeric: tabular-nums`, and inherited theme font family.
- **Direct labeling & a11y:** Label series/peaks directly where legible (minimize eye-travel to legends). Always include `<title>` / `aria-label` plus a companion or toggleable "Show numbers" HTML table so exact values remain accessible and verifiable.

## 4. Analytical Controls vs. Recorded Data

- **View-only controls** (segmented filters, selects, toggles, search, scenario sliders) mutate only the current projection or calculation; never blur them with server-backed mutations.
- **Recorded status** (task completion, approval state, audit pass/fail) renders as read-only text/indicators, not interactive checkboxes that imply persistence.
- **Empty filter states:** When user filters eliminate all rows, keep the filter bar visible and render an inline count (`0 of N match`) plus a one-click `Reset filters` button.
