# Visual System & Anti-Slop Craft (`explore`, `tokens`, `craft`, `distill`)

Prevent **both** first-order AI slop (generic purple gradients, glassmorphic card-soup, Inter + 3-column bento grids, icon-in-tinted-circle) **and** second-order anti-slop homogenization (forcing every consumer app into a dark Linear table or every utility into beige editorial serif).

## 1. 4-Axis Aesthetic Coordinates (`DESIGN.md` Thesis)
Anchor every product on four explicit dials instead of vague adjectives ("clean, modern"):
1. **Density:** `Compact Pro-Tool` (dense ledgers, 12–13px UI metadata, high info/px) ↔ `Airy Consumer` (generous breathing room, 15–16px body).
2. **Personality:** `Utilitarian / Quiet` (interface recedes behind user content) ↔ `Expressive / Editorial` (sculptural display type, warm hospitality rhythm).
3. **Materiality:** `Flat Typographic` (`1px` hairlines, tonal steps, zero drop shadows) ↔ `Tactile / Elevated` (soft layered surfaces, subtle control shadows).
4. **Color Posture:** `Monochrome + 1 Surgical Accent` (neutrals carry 95%, accent strictly on primary CTA/outcome/focus) ↔ `High-Chroma`.

Plus: **2 Reference Anchors** (exact traits borrowed & rejected) and **3 Context-Specific Anti-Goals** banned for *this* product.

## 2. Two Craft Modes (Match the Surface—Never Cross-Contaminate)
- **Pro-Tool Utility Mode** (dashboards, dev tools, file/admin managers):
  - Compact single-strip telemetry bars instead of 4-card KPI grids; tabular columns with right-aligned `tabular-nums`; full readable URLs/IDs; left-aligned scannable headers; zero decorative icons.
- **Consumer / Editorial Mode** (product/marketing pages, marketplaces, onboarding):
  - **Sculptural Display Headlines:** Apply `text-wrap: balance` on `h1`/`h2` so lines break symmetrically with zero dangling prepositions (`"make $1,624 on / Stayloop"`) or single-word orphans.
  - **Mobile Thumb-Zone Primary CTA:** On `<= 480px`, prefer a single full-width sticky bottom CTA bar and **hide** the duplicate top-right header CTA so only **1** primary CTA is visible per viewport (never stack 2–3 identical `"Get started"` buttons).
  - **Warm Editorial Visuals:** Avoid flat geometric smiley circles or raw box diagrams for people/illustrations; use layered warm SVG portraits/scenes, subtle tonal depth, and unhurried whitespace bands.

## 3. Structural Layout, Typography & Contrast Discipline
- **Proximity over borders (`maxCardNesting <= 1`):** Group related elements with spacing ratios (`4 / 8 / 16 / 24 / 32px`) and `1px` hairline dividers—never nest bordered cards inside bordered cards. Use a fixed `z-index` token scale (no arbitrary `z-9999`).
- **Typographic balance & honest control geometry:** Use `text-wrap: balance` on headings and `text-wrap: pretty` on body copy. Slider tick labels must align proportionally to `[min, max]` (never space `"7"` evenly at 33% on a `1–30` track); reserve underlines strictly for real links.
- **Semantic tokens only:** Define all colors once in `:root` / `[data-theme]`. Every readable text pair must hit `>= 4.5:1` normal / `>= 3.0:1` large. Never use muted gray (`< 4.5:1`) for essential labels or error copy.
- **Copy is layout:** Use specific domain verbs ("Revoke link", "Empty Trash (14.2 GB)") and delete filler headers ("Ready to host on X?", "Welcome to Y!").

## 4. `distill` Pass (Visual Deslop Checklist — Run Before Final `ui-verify`)
1. **Box count:** Flatten any bordered wrapper that wraps another bordered card (`maxCardNesting <= 1`).
2. **Duplicate CTA & control audit:** Ensure the primary CTA appears **once** per viewport and no persistent floating button collides with content or controls.
3. **Adjacent content duplication audit:** Delete starter-question chips, badges, or banners that mirror text/questions already open right beside them.
4. **Focal point & optical scan:** Squint at rendered desktop + mobile PNGs—verify 1 clear focal point, balanced headline breaks, aligned slider/table columns, and zero truncated pills.
