---
name: pdesign-canvas
description: Lean pdesign discipline for standalone interactive pages and canvases (dashboards, reports, trackers, calculators, explainers beside chat). Covers page-vs-chat gating, width/block architecture, runtime/state hygiene, editorial copy, safety guardrails, surgical follow-ups, and Chromium ui-verify.mjs gating.
---

# pdesign-canvas — Interactive Pages & Analytical Canvases

Companion skill to `pdesign` for self-contained interactive pages users open beside chat, operate (filter, sort, compare, calculate), iterate on, and share.

## 1. Page vs. Chat Gate

Build a Page only when at least one holds:
- **Operable surface:** The user will filter, sort, compare, adjust inputs, or compute (dashboard, tracker, calculator, interactive explainer, small tool).
- **Revisitable or shareable brief:** Findings paired with structured tables, charts, or diagrams they will return to or share.
- **Iterative work:** A living plan, comparison matrix, or report they will refine across turns—or an explicit request for a page, dashboard, report, or memo.

**Stay in chat for:** short answers, drafted messages/emails, raw code snippets, plain summaries or checklists, a single small chart/table, or when another format (deck, PDF, doc, sheet) was requested.

**Chat handoff:** Once finished or updated, reply in chat with 1–2 sentences (what it is or what changed) plus its link/preview—never duplicate the Page body in chat.

## 2. Runtime, State & Theme Contract

- **Self-contained artifact:** Ship a single `.html` file, a co-located static folder (`index.html` + `data.csv`/`data.parquet`), or a host-native `.tsx` module. If a host kit/runtime exists (`show_html`, `publish_page`, host canvas SDK), obey its exact API, pinned library versions, and theme hooks.
- **Embedded data, zero surprise network:** Embed data at write time (or load co-located local files). No unexpected `fetch()`, no `<form>` full-page `onSubmit`, no fragile external image hotlinks—inline SVGs or store local/host assets with explicit `alt` and aspect ratio.
- **Static vs. interactive empty states:**
  - *Static reports/memos:* Omit optional sections with no data; never render placeholder cards, `"TBD"`, or hollow frames.
  - *Interactive/filterable views:* Model mutually exclusive states (`populated | empty-filter | loading | error | extreme-data`). Zero filter matches show an inline reason + `Reset filters`—never a blank void.
- **Honest controls:** On reports/dashboards, controls change only the *view or what-if projection*; render recorded status read-only (never fake editable checkboxes). Label `localStorage`/URL-hash persistence explicitly as local.
- **Semantic tokens & polarity:** Inherit host theme tokens when embedded; otherwise define all colors/fonts once in `:root` + `[data-theme="dark"]` (plus `prefers-color-scheme` fallback) with zero raw hex/rgb outside tokens, and support `[data-theme]` switching (`window.__SET_UI_THEME__`).

## 3. Shape, Widths & Mobile Reflow

- **Flat structure (`maxCardNesting <= 1`):** One `Page` header (title + 1–2 sentence summary) → flat `Section`s with headings and purposeful blocks (prose, properties, steps, table, chart, diagram, code block, callout). Never nest bordered cards or wrap blocks in redundant outer boxes.
- **Navigation:** Pages with **6+ sections** open with a compact jump-link Table of Contents.
- **Width modes:** `column` (`700px`) for reading reports/memos; `wide` (`1160px`) for dashboards, wide tables, 2–3 column grids, diagrams, trackers; `full` (`100%`) only when every pixel is needed (maps, node graphs, split tools).
- **Mobile (`360px`–`390px`):** Grids stack cleanly; zero fixed container widths; wide tables live in `overflow-x: auto` wrappers with short headers; inputs `>= 16px` and targets `>= 44px` (`../pdesign/references/motion-and-touch.md`).
- **Restraint:** At most **1–2 callouts** per page (tones strictly `info | success | warning | danger`). Put copy-paste snippets in code blocks. For charts, diagrams, or custom SVGs, load `references/dataviz-and-svg.md`.

## 4. Visual Craft, Copy & Safety

- **Default look:** Flat Typographic / Analytical—proximity and `1px` hairlines over boxes; neutral ink for text/chrome (`>= 4.5:1`), color reserved for data marks; zero decorative cards, badges, gradients, shadows, emojis, or fake logos unless `DESIGN.md` or the user specifies a palette.
- **Copy:** Lead every section with the takeaway; one-line bullets; no inline bold-soup; code/paths in backticks; direct Unicode (no `\u` escapes); `Intl` + `tabular-nums` for numbers/currency; unambiguous dates; airport codes + local timezones for travel.
- **Safety & privacy:** Never impersonate a company/official UI, clone another product's chrome or fake a chat transcript, collect passwords/cards/IDs, or use scare/prize/urgency dark patterns. Treat published links as public—never embed secrets or unrequested private rows.

## 5. Surgical Iteration & Verification Gate

- **Follow-ups edit in place:** Inspect the current page once and patch only the affected section or pointed element; full rewrite only for spread-out structural changes. Never drop existing data/controls silently.
- **`distill` + Tier-1 Chromium gate:** Strip duplicate chrome/CTAs (`../pdesign/references/visual-system.md`), then verify standalone web pages before sharing:

```bash
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs path/to/index.html \
  --viewports 1440x900,360x800 --themes light,dark --strict-tokens --strict-motion --auto-probe
```

- **Troubleshooting:** *Failed render/typecheck:* patch before sharing any link. *Overflow at `360px`:* wrap tables in `overflow-x: auto`, shorten headers, size SVGs via `viewBox`. *Card-nesting or raw-color failure:* flatten wrappers to `1px` hairlines and move colors into tokens.
