# Brownfield Surface Audit & Surgical Improvement Plan (`improve`)

Audit one existing product surface against the design system that actually governs it—preserving product identity, reusing existing owners, and emitting a self-contained implementation plan for `@coder`.

> Strictly read-only on product source. Never mutate product code, install packages, or invent a redesign during an `improve` audit.

## 1. Trace One Coherent Surface
- Select one deployable app and one coherent surface family (e.g., Settings, Share Drawer, Billing). Never synthesize an entire monorepo into one surface.
- Trace the **actual rendered path**: routes → layouts → compositions → shared components/variants → resolved tokens & stylesheets. Never start from a repo-wide grep for inconsistencies.
- Only proven runtime links count (imports, props, resolved CSS inheritance, rendered output). Exclude unreferenced packages, playgrounds, drafts, migrations, and legacy systems.

## 2. Reconstruct the Local Governing System
Inspect `DESIGN.md` (if current and governing), active tokens/themes, and shared primitives on the traced path. Absence of `DESIGN.md` is not itself a finding. Summarize first:
- **Audited surface** / **Design sources** / **Documented decisions** / **Governing owners & consumers** / **Explicit exceptions** (`None documented` if none cited).

## 3. Three-Proof Finding Gate
Candidates from inspection (labels, active states, responsive branches, sibling variants) become findings **only** when their fix primarily changes visual presentation, copy, layout, styling, or conformance to a documented design rule—AND all three proofs pass:
1. **Contract:** Cite a binding design decision for this property and scope, OR a direct user-facing contradiction within the same task. ("Generally", repetition, naming, or personal preference are not contracts.)
2. **Runtime:** Prove the cited owner/value reaches the affected surface along the traced path.
3. **Correction:** State **one deterministic change** naming the exact existing token, variant, primitive, or exemplar. Reject if multiple valid fixes exist or product intent must be invented.

*Scope discipline:* Source inspection proves token, type, color, spacing, layout, copy, variant, and responsive-branch drift; hierarchy, prominence, and visual coherence require real rendered evidence (`ui-verify.mjs` / screenshots). For pure accessibility audits use `accessibility.md`; for PR/build visual QA use `critique-rubric.md`.

## 4. Falsify & Cap at Top 3
Re-open every cited source and try to falsify each candidate. Delete it if: the code doesn't match, the rule doesn't govern that surface, counterevidence shows the exception is intentional, multiple corrections fit, or another finding shares the same root cause.

Report at most **3** surviving findings ordered by confidence, user impact, reach, and fix cost:

```markdown
## Findings
| # | Problem | Evidence | Proposed change | Scope | Confidence |
| --- | --- | --- | --- | --- | --- |

## Improve first
<Single highest-leverage surviving finding and why—never merge findings.>
```

If none survive, state `No supported findings were found.` Stop and confirm scope before drafting plans (unless the user already specified the target change).

## 5. Self-Contained `@coder` Handoff Plan
Write **one plan per root cause** (e.g. under `design-plans/` or `UI_SPEC.md`) assuming `@coder` has zero conversation context:
- **Written against:** `<git commit>`
- **Evidence chain:** Surface, observed problem, cited design evidence, owner, affected consumers, and any remaining uncertainty.
- **Design decision & Reuse:** Root fix + exact existing tokens/primitives/exemplar paths to reuse (justify any new primitive by proving why existing owners cannot express it).
- **Changes (per file/surface):** `Change` (exact edit) / `Preserve` (valid behavior & identity) / `Verify` (observable outcome).
- **Scope:** `Inherit` (consumers updated automatically) / `Verify` (neighbors to check) / `Exclude` (intentional exceptions).
- **Validation (`done_when`):** Exact `ui-verify.mjs --strict-tokens --strict-motion --auto-probe` + repo test command and expected result.
- **Stop conditions & `DESIGN.md` delta:** Explicit abort triggers if assumptions fail or scope widens, plus any post-acceptance `DESIGN.md` update.

---
*Refactored from [ibelick/skills `improve-ui`](https://github.com/ibelick/skills) (MIT) for `pdesign`.*
