# pdesign

A lean, `pstack`-inspired, `pskill`-tier UI/UX design discipline + zero-dependency headless Chromium verification & measurement stack (`ui-verify.mjs`, `measure.mjs`) built for our OpenMausBot + `ai-route` / `ai-flow` agent fleet.

## Why `pdesign` Exists

Engineering skills alone don't prevent AI UI slop (card-in-card nesting, duplicate CTAs, unreadable muted contrast, tiny mobile touch targets, floating overlays colliding with interactive elements). Conversely, bloated 40-rule design prompts waste context and collapse every app into one generic house style.

`pdesign` combines **both** empirically validated halves:
1. **Lean Design Discipline (`skills/pdesign` ~4.1 KB always-on `SKILL.md` + 8 on-demand references, plus companion skills `pdesign-canvas` and `pdesign-taste`):**
   - **4-Axis Aesthetic Coordinates & `DESIGN.md` Grounding** (*Density*, *Personality*, *Materiality*, *Color Posture*) supporting both **Pro-Tool Utility** and **Consumer / Editorial** craft modes, plus evidence-gated `DESIGN.md` authoring/reconstruction (`design-md.md`) and read-only brownfield drift auditing (`brownfield-audit.md`).
   - **Executable Visual Taste Extraction (`pdesign-taste`)** turning any URL, image, video, or app reference into a measured, live-code pan-and-zoom taste canvas (`taste/<slug>/`) with `:root` tokens, numbered rules, interactive specimens, and automated Chromium checking (`measure.mjs`).
   - **Data Shape & Hostile Content First** (closed sum-type UI state matrices + schema-backed `ExtremeData` / `break-ui` worst-case resilience).
   - **One Focal Point, Proximity Over Boxes, and Visual `distill` Pass** (actively subtracting duplicate chrome and redundant controls).
   - **Motion Restraint, Rendering Performance & Mobile Touch Physics** (frequency-first animation gating, compositor-only curves, FLIP/scroll-timeline/blur/layer hygiene, reduced-motion, scoped hover, `>=16px` mobile inputs, direct-manipulation gestures).
   - **Priority-Ordered Accessibility (`accessibility.md`)** (accessible names, native semantics, modal focus trapping/restoration, form `aria-describedby`/`aria-live`, non-color state parity).
   - **Interactive Canvas & Analytical Page Discipline (`pdesign-canvas`)** (page-vs-chat gating, `column`/`wide`/`full` width grammar, chart-type & custom SVG hygiene, editorial copy, safety/privacy guardrails, and surgical follow-up edits).
   - **Human Taste Gate** boundaries for greenfield aesthetic direction and top-level IA.
2. **Deterministic Headless Chromium Gate (`scripts/ui-verify.mjs`, 0 prompt tokens):**
   - Runs real headless Chrome via CDP across `State × Viewport × Theme` before any cross-family VLM critique tokens are spent.
   - Enforces **13 core Tier-1 checks** plus **8 `--strict-motion` motion & mobile-touch checks** (`transition: all`, layout-property animation, `>400ms` transitions, `scale(0)` enters, real CDP `prefers-reduced-motion: reduce` verification, `<16px` mobile inputs, unscoped `:hover`, and `100vh` mobile shells).

## Layout

```text
skills/
├── pdesign/
│   ├── SKILL.md                    # Always-on core rules, playbook router & Human Taste Gate (~4.1 KB)
│   ├── references/
│   │   ├── brief-and-states.md     # Framing, closed sum-type State Matrix, break-ui fixtures, Rung-5 probes
│   │   ├── visual-system.md        # 4-Axis Coordinates, Pro-Tool vs Consumer/Editorial Craft Mode, distill
│   │   ├── design-md.md            # Create/reconstruct/update DESIGN.md from repo or rendered URL
│   │   ├── brownfield-audit.md     # Read-only design-drift audit (3-proof gate) & self-contained @coder plan
│   │   ├── accessibility.md        # Priority-ordered WCAG/ARIA, keyboard, modal focus & form error hygiene
│   │   ├── motion-and-touch.md     # Frequency-first motion, scroll/layer perf, mobile touch & gestures
│   │   ├── critique-rubric.md      # 3-Tier Verifiability Spectrum, 5-Rung Ladder, cross-family VLM rubric
│   │   └── fleet-routing.md        # Single-Pass vs design-coder-qa vs visual arena gates & vision caps
│   └── scripts/
│       └── ui-verify.mjs           # Zero-dependency headless Chromium CDP verifier (Tier-1 + Rung-5 probes)
├── pdesign-canvas/
│   ├── SKILL.md                    # Standalone interactive pages, reports, dashboards, calculators
│   └── references/
│       └── dataviz-and-svg.md      # Chart selection grammar, bounded dataviz palettes, custom SVG & controls
└── pdesign-taste/
    ├── SKILL.md                    # Executable taste extraction from URLs, images, videos, or codebases
    ├── scripts/
    │   └── measure.mjs             # Zero-dependency Chromium CDP measurer & taste-canvas gate (Bun + Node)
    └── assets/
        └── canvas/
            ├── index.html          # Starter taste canvas template
            └── canvas.js           # Pan-and-zoom Shadow DOM canvas runtime
scripts/
└── sync-skills.sh                  # Link/unlink all repo skills (pdesign, pdesign-canvas, pdesign-taste)
tests/
├── run-tests.mjs                   # Regression suite for ui-verify.mjs & pdesign-taste measure.mjs
└── fixtures/                       # Intentional-fail and clean-pass HTML fixtures
```

## Usage

```bash
# Link all pdesign skills (pdesign, pdesign-canvas, pdesign-taste) into ~/.agents/skills
./scripts/sync-skills.sh --link
./scripts/sync-skills.sh --status

# Run Tier-1 + motion/mobile + Rung-5 verification against any HTML file or local dev URL
bun ~/.agents/skills/pdesign/scripts/ui-verify.mjs path/to/index.html \
  --out /tmp/ui-verify-out \
  --strict-tokens \
  --strict-motion \
  --auto-probe

# Measure a reference site and validate a built taste canvas
bun ~/.agents/skills/pdesign-taste/scripts/measure.mjs site https://example.com /tmp/taste-ref
bun ~/.agents/skills/pdesign-taste/scripts/measure.mjs check taste/example/index.html /tmp/taste-check

# Run the regression suite (ui-verify.mjs + pdesign-taste measure.mjs)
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

## Acknowledgments

`pdesign-taste`, `design-md.md`, `brownfield-audit.md`, `accessibility.md`, and rendering-performance additions in `motion-and-touch.md` adapt ideas and tooling from [ibelick/skills](https://github.com/ibelick/skills) (MIT License), refactored for `pdesign`'s lean token budget and headless Chromium CDP verification architecture.
