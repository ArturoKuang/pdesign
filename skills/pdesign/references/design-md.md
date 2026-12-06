# Creating & Updating `DESIGN.md` (`design-md`)

Document or reconstruct the governing design language of one coherent product or website in `DESIGN.md`. Record the rules that govern it—never an inventory of every literal value that happens to exist.

## 1. Boundaries
- Modify **only** `DESIGN.md`. Never alter product source, dependencies, configs, or generated files.
- Never promote accidental literals, utility classes, local overrides, or visual guesses into product-wide rules.
- When updating an existing `DESIGN.md`, preserve accepted decisions unless the user or current governing evidence explicitly replaces them. Report conflicts outside `DESIGN.md`.

## 2. Two Evidence Modes

| Mode | When to Use | Evidence Authority Order |
|---|---|---|
| **Repository Mode** | Local product repo is available (always preferred over URL). Write `DESIGN.md` at the selected product's root; if multi-product and ambiguous, ask first. | 1. Existing `DESIGN.md` & explicit repo guidance → 2. Tokens, themes & global styles → 3. Shared primitives & variants → 4. Representative rendered routes → 5. Local overrides. Exclude unreferenced proposals, examples, legacy packages, or generated outputs. |
| **URL Mode** *(Reconstructed Draft)* | Public URL without source repo. Requires real rendered browser access at desktop + mobile (`bun ~/.agents/skills/pdesign-taste/scripts/measure.mjs site <url> <tmp>`). Sample up to 3 distinct same-origin templates for site-wide rules. | Computed styles + loaded stylesheets on rendered elements. Never fabricate a `DESIGN.md` from raw HTML, copy, or screenshots alone. Label the output as a **reconstructed draft**. |

## 3. Evidence Gate (Every Claim & Token)
Normalize every candidate through `role → value → source → scope → recurrence → confidence`:
- **Repository rule:** Keep a prose rule only if backed by explicit guidance, a named shared token/variant, or a shared owner used by `>= 2` audited surfaces.
- **URL 3-proof gate:** Keep a value or claim only when all three hold:
  1. **Observation:** Visible or computed on the rendered page.
  2. **Basis:** Computed value agrees with a loaded declaration/custom property, OR recurs for the same role across sampled pages/viewports.
  3. **Consequence:** Changes a concrete implementation choice.
- Preserve exposed custom-property names only when directly observed; never invent semantic aliases or derive missing scale steps (e.g., if only `--radius` exists, record `base`—don't invent `sm`/`md`/`lg`).

## 4. Document Structure & Optional Frontmatter
Open with `## Overview` stating the product's purpose, **Craft Mode** (*Pro-Tool Utility* vs. *Consumer / Editorial*), **4-Axis Aesthetic Coordinates** (*Density*, *Personality*, *Materiality*, *Color Posture*), **2 Reference Anchors**, and **3 Anti-Goals** (in URL mode, state only observable presentation—never invent brand personality).

Add **only** supported sections in this order (omit empty ones; never reorder):
1. `Colors`  2. `Themes`  3. `Typography`  4. `Layout`  5. `Elevation & Depth`  6. `Shapes`  7. `Components`  8. `Do's and Don'ts` *(only explicit prohibitions)*.

- **Optional `@google/design.md` YAML frontmatter:** When the repo uses machine-exportable `DESIGN.md` frontmatter, use flat export-safe mappings (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`) for `colors`, `rounded`, `spacing`, and mapping-shaped `typography.<role>` with canonical fields only (`fontFamily`, `fontSize`, `lineHeight`, `fontWeight`, `letterSpacing`—never scalar entries). Validate with `npx @google/design.md lint DESIGN.md` and `npx @google/design.md export --format <css-tailwind|json-tailwind|dtcg> DESIGN.md` (confirming every populated category emits tokens; never leave exported files behind). Preserve alternate-theme values in a `## Themes` table if the installed spec lacks native mode syntax.

## 5. Final No-Op Pass & Report
Before saving, delete:
- Any sentence outside `## Overview` that does not change an implementation decision.
- Component inventories, documentation methodology, citations/audit notes, and vague filler ("clean, polished, use good judgment").
- Any page-local quirk presented as a product-wide rule or any unstated prohibition.

Report concisely: mode & audited target, path written, governing sources used, conflicts/omissions excluded from `DESIGN.md`, and validation result (if frontmatter lint/export ran).

---
*Refactored from [ibelick/skills `create-design-md`](https://github.com/ibelick/skills) (MIT) for `pdesign`.*
