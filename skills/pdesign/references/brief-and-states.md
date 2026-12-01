# Brief, IA & Exhaustive UI States (`flow-spec` & `craft`)

Apply `type-driven-design` + `pstack` (`Foundational Thinking`, `Model the Domain`) before styling pixels.

## 1. Frame the Job (5 Lines Max)
Before writing markup or specs, state:
1. **User & Job:** Who is acting and what concrete decision/action finishes their task?
2. **Craft Mode:** *Pro-Tool Utility* (high density, tables/ledgers, keyboard-first) or *Consumer / Editorial* (airy rhythm, sculptural display type, thumb-zone mobile CTA).
3. **Primary Viewport Anchor:** The single dominant element/action on first paint.
4. **Hostile Inputs:** Longest realistic string, max/zero counts, slow network, narrow `390px` viewport.
5. **Platform Physics:** Web (URL state, responsive reflow, hover+focus), macOS (menu/shortcuts, window chrome), Android (48dp touch targets, bottom sheets, back gesture).

## 2. Closed Sum-Type State Matrix (Mandatory for Stateful Views)
Never model UI with overlapping booleans (`isLoading`, `hasError`, `isEmpty`). Enumerate mutually exclusive screen states and provide a real interactive fixture or switcher (`window.__SET_UI_STATE__`) for every applicable state:

| State | Required UX Contract |
|---|---|
| `populated` | Realistic domain data (not 3 neat identical cards); clear hierarchy, `tabular-nums` for metrics/sizes/dates. |
| `empty` | Never a blank void. Explain why it's empty + 1 concrete primary CTA (or clear filter recovery). |
| `loading` | Skeleton or progress matching populated geometry (prevents CLS > 0.1). |
| `partial-error` / `error` | Preserve unaffected data; name the actual failure in plain English + concrete recovery action (`Retry`, `Re-authenticate`). |
| `offline` / `degraded` | Explicit connection banner, disabled write controls with explanation, read-only cached data preserved if available. |
| `extreme-data` | Realistic, schema-backed worst-case values injected through the same data boundary (never `"aaaaaaa"`): long hyphenated names (`Aleksandra Wiśniewska-Kowalczyk`), unbreakable emails, 1-char names (`Jo`), singular `1` vs `0` vs `1,284` counts, missing optional fields/avatars, 60+ char filenames/URLs (`overflow-wrap: anywhere` or ellipsis with full `title`/AX name). Wire behind a dev-only state toggle (`window.__SET_UI_STATE__('extreme')`). |

## 3. Orthogonal Environment Axes & Rung-5 Interactive Probes
Verify every view across:
- **Viewport:** Desktop `1440×900` AND Mobile `390×844` (zero horizontal page overflow, touch targets >= `44px` on mobile).
- **Theme:** Light AND Dark polarity when supported (or explicit single-polarity thesis).
- **Input & Rung-5 Probes:** Full keyboard reachability (`Tab`, `Shift+Tab`, `Enter`/`Space`, `Esc` closes modals/drawers) on **both** desktop and mobile (`tabStopsReached > 0`). Wire `--auto-probe` or `--probes` in `ui-verify.mjs` to exercise live interactive transitions (slider drag, accordion toggle, modal open/Esc close, city/filter change) and verify DOM updates.
- **Motion:** Honor `prefers-reduced-motion: reduce`; motion earns its place only for spatial continuity or direct feedback.

## 4. Machine-Checkable `@coder` Handoff Contract
Every design spec handed to `@coder` ends with:
- 4-Axis Aesthetic Thesis (`DESIGN.md` delta) + discriminated union TypeScript/Swift/Kotlin state definition
- Token delta (exact CSS custom properties / theme tokens)
- `done_when`: exact `ui-verify.mjs` command (`--strict-tokens --auto-probe`, `--states`, `--themes`) required to pass Rung 4/5.
