# Skill-friction log — orchestrate-roadmap Icons run, 2026-05-16, beta mode

Sub-agents (Probe / Executor / Critic / Troubleshooter / Integrator / Reflection / Drift-Auditor / Template-Amender) append observations here when they hit awkward edges in the skill itself — missing template guidance, ambiguous procedure, schema gaps, surprising default behavior — anything that's a friction with the **skill** rather than with the **roadmap content**.

The orchestrator reads this at run end and surfaces highlights in the final report.

---

## Source-doc drift caught at Phase 0

The Phase 0 scaffolder is required by its task contract to grep-verify every tool/host/framework reference in the candidate scope before emitting a sub-roadmap that references them. Findings from the 2026-05-16 Icons run scaffolding session:

- **`config.policy.beta_mode` is not documented in `references/config-schema.md`.** The Icons run config.json sets `policy.beta_mode: true` per the scaffolder's instructions, but the config schema reference does not list `beta_mode` as a recognized policy flag. The orchestrator likely ignores unknown keys silently, but the schema should grow this flag formally and document its semantics (e.g., "when true, sub-agents are instructed to append observations to `skill-friction.md`"). No code change required for this run; capture for the skill maintainer.

- **No source-doc drift found in the candidate scope.** The candidate scope text in `docs/roadmap-interaction-primitives.md:646–673` references only:
  - Inline SVG (no external dep — verified `package.json` lacks `lucide-react`, `@radix-ui/icons`, `phosphor-react`).
  - Shell tokens (`--shell-size-*` / `--shell-text-*-color` per the candidate text; the scaffolder adapted to the actually-shipping `--shell-space-*` foundation tokens and a new `--shell-icon-size` CSS var with a `--shell-space-16` default).
  - The three example apps and Playwright e2e (verified all three example-app `package.json` files declare `@playwright/test` and a `pnpm e2e` script).
  - Vitest unit tests in `tests/` (verified `vitest` in root `package.json`).
  - No Storybook, no Ladle, no React Cosmos, no Tailwind, no shadcn, no Radix, no Emotion, no styled-components are referenced in the candidate (the source-doc was already cleaned of Storybook/Ladle drift before this run started, per the prior handoff). Verified by grep — none of these are present in any `package.json`, no `.storybook/` or `.ladle/` directory exists at the repo root, and no `*.stories.*` files exist in the repo.

No items dropped from the emitted sub-roadmap on drift grounds. The `IconButton` sub-phase was dropped on **design** grounds (premature abstraction — `src/panel/panel-action.tsx` is already a button-plus-icon-slot composition with the only call-sites in the repo), not tool-existence grounds. Rationale recorded in `docs/roadmap-icons-primitives.md` under "Decomposition rationale".

---

## Observations during the main run

_(Sub-agents append below as they run. Format suggestion: one bullet per observation, prefix with phase id and sub-agent name.)_
