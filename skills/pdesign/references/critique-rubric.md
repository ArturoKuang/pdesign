# Adversarial Visual QA & Verifiability Rubric (`critique`)

Adapts `pstack`'s `interrogate` + `blast-radius` to UI/UX without blinding QA to perceptual hierarchy or burning vision tokens on lintable bugs. For read-only design-drift audits and `@coder` improvement plans on existing surfaces, load `brownfield-audit.md`; for focused WCAG/ARIA/focus fixes, load `accessibility.md`.

## 1. The 3-Tier Verifiability Spectrum
- **Tier 1 — Deterministic Hard Blocker (`scripts/ui-verify.mjs --strict-tokens --strict-motion --auto-probe`):** Zero LLM opinion. Overflow, clipped text, WCAG AA contrast, hitbox overlap/occlusion, target size (`>=24px` desktop / `>=44px` mobile), Chromium AX tree names/landmarks/headings, desktop+mobile keyboard Tab focus, token compliance, `maxCardNesting <= 1`, duplicate visible primary CTAs, display headline orphans, slider tick alignment, motion/compositor/reduced-motion hygiene, mobile `>=16px` input zoom & hover scoping, runtime errors, and Rung-5 interactive probes. **Must exit `0` before Tier 2 runs.**
- **Tier 2 — Cross-Family Multimodal Critique (VLM `@qa`):** Runs on a *different model family* than the author (`--exclude-family`) with **clean `A1r` context** (spec + diff + <=4 PNGs + gate JSON; never author prose). Evaluates hierarchy, taste/warmth, optical alignment, copy clarity, and non-happy state quality.
- **Tier 3 — Human Taste Gate:** Brand voice, emotional resonance, motion feel, top-level IA tradeoffs. Explicitly unautomated.

## 2. The 5-Rung UI Certainty Ladder
Every report must declare the highest rung proven:
1. **Rung 1 — Claimed in prose/CSS** (worthless)
2. **Rung 2 — Cited source (`file:line`)** (unrendered)
3. **Rung 3 — Static / typecheck / JSDOM** (no real paint)
4. **Rung 4 — Rendered & measured in real browser** (`ui-verify.mjs` green across `State × Viewport × Theme`)
5. **Rung 5 — Interacted E2E + Cross-Family Visual Audit** (interactive probes + desktop/mobile keyboard traversal + independent VLM rubric)

Anything below Rung 4 cannot pass Tier-1 verification.

## 3. Tier-2 VLM Critique Rubric (Evidence-Only Findings)
Every perceptual finding MUST cite `(state, viewport, selector/region, concrete defect, concrete fix)`. Ban vague feedback ("could be cleaner"). Score 1–5 on:
1. **Visual Taste, Restraint & Anti-Slop:** Matches `DESIGN.md` craft mode (*Pro-Tool* or *Consumer/Editorial*)? Free of card-soup, pill-soup, and duplicate chrome?
2. **Typography, Hierarchy & Spacing Rhythm:** Single focal point? Balanced display line breaks (`text-wrap: balance`)? Clear section cadence?
3. **State & Interactive Resilience:** Do empty, error, offline, extreme-data, and interactive transitions (modals, sliders, accordions) feel designed and effortless?
4. **Mobile, Motion & Ergonomic Craft:** Zero truncation, clean thumb-zone primary CTA without duplication, aligned controls, high-contrast dark/light polish, restrained compositor-only motion (0ms on high-frequency keyboard actions), and touch-safe hover/input sizing?

## 4. Verdict Contract
- **P0 (Blocker):** Any Tier-1 failure, broken primary flow, unreadable contrast, occluded control, or missing required state.
- **P1 (Major):** Severe hierarchy confusion, broken mobile layout rhythm, duplicate visible CTAs, ungrounded aesthetic clash, misleading microcopy.
- **P2 (Polish):** Minor optical spacing/alignment or microcopy refinement (non-blocking).
- End with `VERDICT: PASS` (zero P0/P1; never write literal `P0`/`P1`/`BLOCKER` inside a `PASS` block) or `VERDICT: FAIL`.
