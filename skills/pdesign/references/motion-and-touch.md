# Motion, Micro-Interactions & Mobile Touch Physics (`motion`, `mobile-touch`)

Distilled design-engineering craft for motion restraint, compositor-only animation performance, and native-feeling mobile web ergonomics. Motion is never decoration: every transition must earn its frame budget.

## 1. Frequency-First Motion Gate (Should It Animate At All?)
Decide by interaction frequency *before* choosing a curve:

| Frequency | Rule | Examples |
|---|---|---|
| **100+ times/day** | **No animation (`0ms`). Ever.** | Keyboard shortcuts, command palette open/close, list arrow navigation |
| **10s of times/day** | **Remove or `<120ms`** | Hover highlights, subsequent tooltips in a group, tab underline shifts |
| **Occasional** | **Standard (`150–250ms`)** | Modals, drawers, popovers, toasts, filter panels |
| **Rare / first-time** | **Delight allowed (`<=400ms`)** | Onboarding, completion states, explicit spatial explanations |

**Removal pass:** Before shipping a Pro-Tool UI, actively audit and strip sluggish fade-ins on page sections, enter animations on keyboard-triggered surfaces, and hover delays on repeated controls.

## 2. Easing, Timing & Compositor Discipline
- **Choose easing by motion type:**
  - Enter / exit → strong `ease-out` (fast initial response): `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
  - On-screen movement / morph → `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
  - Sheets / drawers → `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
  - Hover / color → `ease` (`100–150ms`); constant progress/marquee → `linear`
  - **Never** use `ease-in` for UI enters (feels sluggish) or built-in weak defaults when intentional motion is needed.
- **Compositor-only properties (60/120fps):** Animate `transform`, `opacity`, and `clip-path` only. **Never** write `transition: all` or animate layout-triggering properties (`width`, `height`, `top`, `right`, `bottom`, `left`, `margin`, `padding`).
- **Physical geometry:**
  - Never scale from `0` — start popovers/dialogs at `scale(0.95); opacity: 0`.
  - Anchor popover `transform-origin` to its trigger (modals stay centered).
  - Give primary/interactive buttons subtle press feedback: `:active { transform: scale(0.97); }`.
  - Keep micro-interactions `<= 300ms` (hard ceiling `400ms` outside progress/loaders).
- **Reduced motion (mandatory):** Always provide `@media (prefers-reduced-motion: reduce)` that collapses transitions/animations or switches movement to instant/minimal opacity fades.
- **Motion review format:** Report animation audits as a markdown table: `| Before | After | Why |`.

## 3. Rendering & Scroll Performance Hygiene
- **Never thrash layout:** Batch all DOM reads before writes—measure once, then animate via `transform` / `opacity` (FLIP) instead of interleaving reads and mutations in one frame.
- **Scroll-linked motion:** Never drive animations from `scroll` listeners, `scrollTop`, or `scrollY`. Prefer CSS Scroll/View Timelines (`animation-timeline: view()`), use `IntersectionObserver` to pause off-screen loops, and ensure every `requestAnimationFrame` loop has an explicit stop condition.
- **Paint, blur & layers:** Restrict paint-triggering transitions (`color`, `background-color`) to small isolated controls; never animate inherited CSS variables on ancestors. Keep `blur()` / `backdrop-filter` animations `<= 8px`, one-shot, and never on large surfaces. Apply `will-change` surgically only during active animation.
- **View Transitions & tool boundaries:** Use View Transitions only for navigation-level shifts—never for interruptible, high-frequency controls. Fix performance inside the project's existing animation stack; do not migrate libraries or mix competing systems that each measure layout.

## 4. Mobile Web & Touch Ergonomics
Design touch surfaces to eliminate the classic "feels like a web page" tells:

| Symptom | Required Fix |
|---|---|
| Hover state sticks after tap | Gate `:hover` inside `@media (hover: hover) and (pointer: fine)` |
| iOS Safari auto-zooms on input focus | Keep `<input>`, `<select>`, `<textarea>` computed `font-size >= 16px` on mobile |
| Address bar clips full-height shell | Use `100dvh` (app shells) or `100svh` (heroes) — avoid `100vh` |
| Content collides with notch / home bar | `viewport-fit=cover` + `env(safe-area-inset-*)` |
| Sluggish tap or gray tap flash | Instant `:active` / pointer-down feedback, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent` |
| Long-press selects button label | `user-select: none` on buttons, tabs, and drag handles |
| Pull-to-refresh or vertical scroll hijacks swipe | `overscroll-behavior: none` on app shell; `touch-action: pan-y` on horizontal carousels |

## 5. Direct-Manipulation Gestures (Sheets, Drawers, Swipes)
- **Track 1:1 from grab offset:** Use Pointer Events with `setPointerCapture`; never snap an element to center on grab.
- **Carry velocity & allow interruption:** Sample recent `pointermove` velocity on release to decide dismiss vs. snap-back, and allow grabbing a moving surface mid-animation without jumping.
- **Verify on hardware when shipping touch flows:** Emulators miss sticky hover, safe-area insets, rubber-banding, and virtual keyboards; run `ui-verify.mjs --strict-motion` for Tier-1 static/emulated checks first.
