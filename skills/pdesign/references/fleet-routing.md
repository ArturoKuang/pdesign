# Fleet Routing, Arena & Vision Token Budgets

Maps `pdesign` onto `ai-route` / `ai-flow` without runaway vision token burn.

## 1. Trigger Gates (Escalate Only on Novelty or Risk)

| Mode | Trigger Gate | Workflow | Budget Cap |
|---|---|---|---|
| **Single Pass + Gate** | Routine UI tweak inside locked `DESIGN.md` (<=2 components). | `@design`/`@coder` (`standard`) → `ui-verify.mjs --strict-tokens --auto-probe`. Skip VLM critique if Tier-1 exits `0` and visual scope is trivial. | 0–2 screenshots, 1 model call |
| **`design-coder-qa`** (`ai-flow`) | Multi-component feature, existing-app redesign, stateful workflow. | `@design` emits `UI_SPEC.md` (4-axis thesis + closed state types + `done_when`) → `@coder` builds in detached worktree → `ai-ci-gate` + `ui-verify.mjs` gate → independent cross-family `@qa` (`--exclude-family`) audits `UI_SPEC.md` + `git diff` + gate-captured PNGs. | Max **4 screenshots** (desktop, mobile, key interactive state, error/empty); 2-strike retry cap |
| **Visual `arena`** | **Only** greenfield aesthetic direction, flagship layout, or explicit request. Never for bug fixes. | 2–3 candidates build **throwaway single-screen HTML/CSS spikes** (no full app boilerplate) → Human Taste Gate or cross-family judge picks 1 winning grammar → structural ideas from losers re-derived cleanly (never pasted). | Max 3 spikes, <= 6 screenshots total, `standard` tier for spikes |

## 2. Token Hygiene Rules
- **Run `ui-verify.mjs` before attaching any PNG to a model.** Fixing contrast/overflow/occlusion/target-size via JSON telemetry costs ~200 tokens instead of 2,000+ vision tokens per retry.
- **Never self-critique screenshots in the same conversation/family that wrote the UI.** Strip author rationale (`A1r` context) when handing off to `@qa`.
- **2-strike premise check:** If 2 visual fixes fail the same layout/contrast check, stop patching CSS and inspect the underlying DOM/layout model (`grid`/`flex`/token contrast math) directly.
