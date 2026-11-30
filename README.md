# pdesign

A lean, `pstack`-inspired, `pskill`-tier UI/UX design discipline + zero-dependency headless Chromium verification gate (`ui-verify.mjs`) built for our OpenMausBot + `ai-route` / `ai-flow` agent fleet.

## Why `pdesign` Exists

Engineering skills alone don't prevent AI UI slop (card-in-card nesting, duplicate CTAs, unreadable muted contrast, tiny mobile touch targets, floating overlays colliding with interactive elements). Conversely, bloated 40-rule design prompts waste context and collapse every app into one generic house style.

`pdesign` combines **both** empirically validated halves:
1. **Lean Design Discipline (~3 KB always-on `SKILL.md` + 4 on-demand references):**
   - **4-Axis Aesthetic Coordinates** (*Density*, *Personality*, *Materiality*, *Color Posture*) supporting both **Pro-Tool Utility** and **Consumer / Editorial** craft modes without second-order homogenization.
   - **Data Shape & Hostile Content First** (closed sum-type UI state matrices + `ExtremeData` resilience).
   - **One Focal Point, Proximity Over Boxes, and Visual `distill` Pass** (actively subtracting duplicate chrome and redundant controls).
   - **Human Taste Gate** boundaries for greenfield aesthetic direction and top-level IA.
2. **Deterministic Headless Chromium Gate (`scripts/ui-verify.mjs`, 0 prompt tokens):**
   - Runs real headless Chrome via CDP across `State × Viewport × Theme` before any cross-family VLM critique tokens are spent.
   - Enforces **13 deterministic Tier-1 checks** (overflow, clipped text, Porter-Duff alpha-composited WCAG AA contrast, hitbox occlusion & overlap, `44px` mobile / `24px` desktop targets, Chromium AX tree names/landmarks/headings, real `Tab` focus traversal on desktop & mobile, token compliance, `maxCardNesting <= 1`, duplicate visible primary CTAs, display headline orphan/dangling words, slider tick-to-thumb geometry, runtime errors, and Rung-5 interactive probes).

## Layout

```text
skills/pdesign/
├── SKILL.md                        # Always-on core rules, playbook router & Human Taste Gate (~3 KB)
├── references/
│   ├── brief-and-states.md         # Framing, closed sum-type State Matrix, Rung-5 probes, @coder handoff
│   ├── visual-system.md            # 4-Axis Coordinates, Pro-Tool vs Consumer/Editorial Craft Mode, distill
│   ├── critique-rubric.md          # 3-Tier Verifiability Spectrum, 5-Rung Ladder, cross-family VLM rubric
│   └── fleet-routing.md            # Single-Pass vs design-coder-qa vs visual arena gates & vision caps
└── scripts/
    └── ui-verify.mjs               # Zero-dependency headless Chromium CDP verifier (Tier-1 + Rung-5 probes)
scripts/
└── sync-skills.sh                  # Link/unlink ~/.agents/skills/pdesign -> ~/.agents/repos/pdesign/skills/pdesign
```

## Usage

```bash
# Link pdesign alongside pskill in ~/.agents/skills
./scripts/sync-skills.sh --link
./scripts/sync-skills.sh --status

# Run Tier-1 + Rung-5 verification against any HTML file or local dev URL
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs path/to/index.html \
  --out /tmp/ui-verify-out \
  --strict-tokens \
  --auto-probe

# Multi-state & theme matrix verification
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs http://127.0.0.1:4173 \
  --states populated,empty,loading,error,extreme \
  --themes light,dark \
  --out /tmp/ui-verify-out \
  --strict-tokens

# Fleet multi-role pipeline (Design -> Coder -> CI + UI Gate -> Cross-Family QA)
ai-flow run --recipe design-coder-qa --repo ~/Projects/taildrive --task "Redesign Share Links drawer"
```
