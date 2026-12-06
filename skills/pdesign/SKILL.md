---
name: pdesign
description: Lean, fleet-native pstack discipline for UI/UX design (v2). Combines Pro-Tool & Consumer/Editorial anti-slop craft, exhaustive UI state matrices, deterministic Chromium verification (ui-verify.mjs), and cross-family visual critique with strict token/vision budgets.
---

# pdesign — Fleet UI/UX Design Discipline (v2)

A `pstack`-inspired, `pskill`-lean design stack: intentional craft + deterministic Chromium verification + human taste gates.

## Always-On Non-Negotiables

1. **Product & Aesthetic Anchor First.** Before pixels, state the user job, primary viewport anchor, craft mode (*Pro-Tool Utility* vs. *Consumer / Editorial*), and 4 aesthetic coordinates (*Density*, *Personality*, *Materiality*, *Color Posture*). Obey `DESIGN.md` if present; if greenfield, pause at the **Human Taste Gate** after 2–3 lightweight spikes.
2. **Data Shape & Hostile Content Before Chrome.** Declare mutually exclusive UI states (`loading | empty | populated | partial-error | offline | extreme-data`) as closed types/fixtures *before* styling. Test 0 items, 60-char unbroken strings, `390px` mobile, and dark mode before polishing the happy path.
3. **One Focal Point; Proximity Over Boxes.** Pick one primary anchor per viewport; demote secondary controls by >=2 hierarchy tiers. Use whitespace, `1px` hairlines, and balanced display type (`text-wrap: balance`) instead of nested cards (`maxCardNesting <= 1`). Never duplicate the same primary CTA in one viewport; subtract a competing control before adding one.
4. **Semantic Tokens & Real Copy Only.** Zero hardcoded hex/rgb outside token blocks; zero lorem ipsum or vague "Confirm / Are you sure?" prompts. Copy length is structural layout.
5. **Prove It Renders & Interacts (5-Rung Certainty Ladder).** Never approve UI from source code (Rung 1–2) or JSDOM (Rung 3). Run `scripts/ui-verify.mjs --strict-tokens --strict-motion --auto-probe` in headless Chromium across viewports/states (Rung 4) and real keyboard/interactive transitions (Rung 5).
6. **Tier-1 Gates Before Vision Tokens.** Run `ui-verify.mjs` *first* (overflow, clips, WCAG AA contrast, hitbox occlusion/overlap, `44px`/`24px` targets, AX names, desktop+mobile Tab focus, card nesting, duplicate CTAs, orphan headlines, slider alignment, compositor-only motion & reduced-motion, mobile `>=16px` inputs & scoped hover, console errors). Spend cross-family VLM critique tokens only after Tier 1 exits `0`.
7. **Steal Ideas, Never Frankenstein Fragments.** From `arena` losers, re-derive structural ideas under the winning aesthetic—never paste mismatched visual components.

## Playbook Router (Load At Most 1–2 References)

| Task | Playbook | Read Reference |
|---|---|---|
| Greenfield / no `DESIGN.md` | `explore` (2–3 spikes → Human Gate) | `visual-system.md` + `fleet-routing.md` |
| Document / reconstruct `DESIGN.md` from repo or URL | `design-md` | `design-md.md` |
| Extract visual taste from URL, image, or video | `taste` | `../pdesign-taste/SKILL.md` (companion skill) |
| Palette, type, token system | `tokens` | `visual-system.md` |
| Flows, IA, `@coder` handoff | `flow-spec` | `brief-and-states.md` |
| Build or redesign screen | `craft` | `brief-and-states.md` + `visual-system.md` |
| Motion, perf, gestures, or mobile feel | `motion` / `mobile-touch` | `motion-and-touch.md` |
| Accessibility, ARIA, forms, modal focus | `a11y` | `accessibility.md` |
| Stress-test with worst-case data | `break-ui` | `brief-and-states.md` |
| Declutter AI-slop screen | `distill` | `visual-system.md` |
| Audit existing surface for drift / handoff plan | `improve` | `brownfield-audit.md` |
| Interactive page, report, dashboard, calculator | `canvas` | `../pdesign-canvas/SKILL.md` (companion skill) |
| Audit live build / PR | `critique` | `critique-rubric.md` |

## Human Taste Gate vs. Autonomous Craft

- **Autonomous:** Locked tokens, non-happy states, WCAG/keyboard/overflow fixes, `distill`, platform idioms (Web/macOS/Android).
- **Pause & Propose 2–3 Directions:** Greenfield aesthetic thesis, top-level IA/nav, density-vs-simplicity tradeoffs, breaking muscle memory.
