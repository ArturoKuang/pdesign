# pdesign

A lean, `pstack`-inspired, `pskill`-tier UI/UX design discipline + zero-dependency headless Chromium verification gate (`ui-verify.mjs`) built for our OpenMausBot + `ai-route` / `ai-flow` agent fleet.

## Why `pdesign` Exists

Engineering skills alone don't prevent AI UI slop (card-in-card nesting, duplicate CTAs, unreadable muted contrast, tiny mobile touch targets, floating overlays colliding with interactive elements). Conversely, bloated 40-rule design prompts waste context and collapse every app into one generic house style.

`pdesign` combines **both** empirically validated halves:
1. **Lean Design Discipline (`skills/pdesign` ~3.6 KB always-on `SKILL.md` + 5 on-demand references, plus `skills/pdesign-canvas` for standalone interactive pages):**
   - **4-Axis Aesthetic Coordinates** (*Density*, *Personality*, *Materiality*, *Color Posture*) supporting both **Pro-Tool Utility** and **Consumer / Editorial** craft modes without second-order homogenization.
   - **Data Shape & Hostile Content First** (closed sum-type UI state matrices + schema-backed `ExtremeData` / `break-ui` worst-case resilience).
   - **One Focal Point, Proximity Over Boxes, and Visual `distill` Pass** (actively subtracting duplicate chrome and redundant controls).
   - **Motion Restraint & Mobile Touch Physics** (frequency-first animation gating, compositor-only curves, reduced-motion, scoped hover, `>=16px` mobile inputs, direct-manipulation gestures).
   - **Interactive Canvas & Analytical Page Discipline (`pdesign-canvas`)** (page-vs-chat gating, `column`/`wide`/`full` width grammar, chart-type & custom SVG hygiene, editorial copy, safety/privacy guardrails, and surgical follow-up edits).
   - **Human Taste Gate** boundaries for greenfield aesthetic direction and top-level IA.
2. **Deterministic Headless Chromium Gate (`scripts/ui-verify.mjs`, 0 prompt tokens):**
   - Runs real headless Chrome via CDP across `State × Viewport × Theme` before any cross-family VLM critique tokens are spent.
   - Enforces **13 core Tier-1 checks** plus **8 `--strict-motion` motion & mobile-touch checks** (`transition: all`, layout-property animation, `>400ms` transitions, `scale(0)` enters, real CDP `prefers-reduced-motion: reduce` verification, `<16px` mobile inputs, unscoped `:hover`, and `100vh` mobile shells).

## Layout

```text
skills/
├── pdesign/
│   ├── SKILL.md                    # Always-on core rules, playbook router & Human Taste Gate (~3.6 KB)
│   ├── references/
│   │   ├── brief-and-states.md     # Framing, closed sum-type State Matrix, break-ui fixtures, Rung-5 probes
│   │   ├── visual-system.md        # 4-Axis Coordinates, Pro-Tool vs Consumer/Editorial Craft Mode, distill
│   │   ├── motion-and-touch.md     # Frequency-first motion gate, compositor curves, mobile touch & gestures
│   │   ├── critique-rubric.md      # 3-Tier Verifiability Spectrum, 5-Rung Ladder, cross-family VLM rubric
│   │   └── fleet-routing.md        # Single-Pass vs design-coder-qa vs visual arena gates & vision caps
│   └── scripts/
│       └── ui-verify.mjs           # Zero-dependency headless Chromium CDP verifier (Tier-1 + Rung-5 probes)
└── pdesign-canvas/
    ├── SKILL.md                    # Standalone interactive pages, reports, dashboards, calculators (~5.8 KB)
    └── references/
        └── dataviz-and-svg.md      # Chart selection grammar, bounded dataviz palettes, custom SVG & controls
scripts/
└── sync-skills.sh                  # Link/unlink all repo skills (pdesign, pdesign-canvas) into ~/.agents/skills/
tests/
├── run-tests.mjs                   # Regression suite for ui-verify.mjs (bad vs good fixtures)
└── fixtures/                       # Intentional-fail and clean-pass motion/mobile HTML fixtures
```

## Usage

```bash
# Link all pdesign skills (pdesign, pdesign-canvas) into ~/.agents/skills
./scripts/sync-skills.sh --link
./scripts/sync-skills.sh --status

# Run Tier-1 + motion/mobile + Rung-5 verification against any HTML file or local dev URL
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs path/to/index.html \
  --out /tmp/ui-verify-out \
  --strict-tokens \
  --strict-motion \
  --auto-probe

# Run the ui-verify.mjs fixture regression suite
bun tests/run-tests.mjs

# Multi-state & theme matrix verification
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs http://127.0.0.1:4173 \
  --states populated,empty,loading,error,extreme \
  --themes light,dark \
  --out /tmp/ui-verify-out \
  --strict-tokens

# Fleet multi-role pipeline (Design -> Coder -> CI + UI Gate -> Cross-Family QA)
ai-flow run --recipe design-coder-qa --repo ~/Projects/taildrive --task "Redesign Share Links drawer"
```
