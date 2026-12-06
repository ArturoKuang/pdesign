# Accessibility, Focus & Form Hygiene (`a11y`)

Priority-ordered accessibility rules for interactive controls, forms, dialogs, and WCAG AA compliance. Prefer native HTML semantics and minimal, surgical diffs—never rewrite unrelated UI or migrate component libraries unasked.

## 1. Accessible Names (P0 — Critical)
- Every interactive control must have a programmatic accessible name (verified by Chromium AX tree in `ui-verify.mjs`).
- Icon-only buttons require `aria-label` or `aria-labelledby`; decorative icons/SVGs require `aria-hidden="true"`.
- Every `<input>`, `<select>`, and `<textarea>` must be paired with a real `<label>` (or `aria-label`/`aria-labelledby`).
- Links use descriptive destination copy (never `"Click here"` or `"Read more"` alone).

## 2. Keyboard Access & Native Semantics (P0 — Critical)
- Use native `<button>`, `<a href>`, and `<input>` instead of clickable `<div>`/`<span>` hacks.
- All interactive controls must be reachable via `Tab` / `Shift+Tab` in logical DOM order; **never** use `tabindex > 0`.
- Keep keyboard focus clearly visible (`:focus-visible`)—never remove `outline` without a high-contrast replacement.
- Never rebuild complex keyboard/focus behavior (menus, comboboxes, popovers, dialogs, tabs) by hand when the project already provides accessible primitives (`Radix`, `React Aria`, `Base UI`)—and never mix primitive systems inside one interaction surface.
- Preserve heading hierarchy (no skipped levels), real lists (`<ul>`/`<ol>`), and `<th scope>` for table headers. Only add ARIA when native HTML cannot express the state, and include all required ARIA attributes for any custom `role`.

## 3. Dialogs, Modals & Destructive Actions (P0 — Critical)
- Trap focus inside open modals, move initial focus into the dialog on open, and restore focus to the triggering element on close.
- `Escape` closes dialogs, drawers, menus, and popovers; opening an overlay must not jump or scroll the background page.
- Require an explicit confirmation dialog (`AlertDialog`) with domain-specific action verbs for destructive or irreversible actions (never vague `"Confirm / OK"`).

## 4. Forms, Validation & Announcements (P1 — High)
- Show validation errors next to the offending control and link both errors and helper text with `aria-describedby` + `aria-invalid="true"`.
- Mark required fields programmatically (`required` / `aria-required="true"`).
- Announce critical form/async errors with `aria-live` (`polite` or `assertive`), loading regions with `aria-busy` or status text, and disclosure triggers with `aria-expanded` + `aria-controls`.
- Never use transient toasts as the sole channel for critical errors or confirmation state.
- Disabled submit buttons must explain *why* they are disabled; **never** block paste in `<input>` or `<textarea>` fields.

## 5. Contrast, States & Media (P1 — Medium/High)
- Meet WCAG AA contrast (`>= 4.5:1` normal text, `>= 3.0:1` large text and essential UI icons/borders).
- Every hover-only interaction must have a keyboard focus/activation equivalent.
- Disabled and selected states must not rely on color alone (pair with opacity/icon/border/text/ARIA state).
- Provide meaningful `alt` text for informative images (`alt=""` for decorative ones), captions for speech video, and `prefers-reduced-motion` support.

## Audit Output & Verification
When auditing a file, report findings in priority order (`1 → 5`) with: **exact snippet/selector**, **user impact (1 sentence)**, and **minimal code fix**. Then verify live AX names, contrast, and desktop+mobile keyboard traversal with `scripts/ui-verify.mjs --strict-tokens --strict-motion --auto-probe`.

---
*Refactored from [ibelick/skills `fixing-accessibility`](https://github.com/ibelick/skills) (MIT) for `pdesign`.*
