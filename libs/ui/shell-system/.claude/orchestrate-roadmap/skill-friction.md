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

- [executor 1.1] Phase 0's committed `.claude/orchestrate-roadmap/config.json` fails `pnpm check` (biome) on master with the same content the orchestrator just emitted — `pnpm ready` cannot pass without first running `pnpm biome format --write` on that file. Pre-existing bug since b457558 (Phase 0 commit). — Suggested fix: have the Phase 0 scaffolder run `pnpm biome format --write` on its own output before committing, OR add `!.claude/**` to the biome `files.includes` list in this repo's biome.json so orchestrator scratch files aren't gated by the production-code formatter.
- [executor 1.1] Spec's Files-to-edit list omits `tsup.config.ts` even though shipping a new component CSS file (here `src/icons/icons.css`) requires adding it to `PRIMITIVE_CSS` so it lands in the consumer-facing `dist/components.css` bundle. Without the wiring, `.shell-icon` is unreachable from any consumer that imports `shell-system/preset.css` or `shell-system/components.css`. — Suggested fix: the roadmap spec authoring template should call out `tsup.config.ts` (or the build's CSS-bundle manifest, whatever that is per project) as a mandatory Files-to-edit row whenever the phase introduces a new primitive directory with a co-located CSS file.
- [executor 1.1] `noSvgWithoutTitle` (biome a11y rule) fires on every decorative `<svg>` even when `aria-hidden="true"` is set — the rule is satisfied by `aria-label` / `<title>` / `aria-labelledby` but NOT by `aria-hidden`. For an icon library whose primary contract is "decorative by default", the only paths are (a) per-icon biome-ignore, (b) per-icon `aria-label` (defeats the contract), or (c) one biome.json override scoping the rule off `src/icons/**`. Executor chose (a) with a justified single-line ignore on the shared IconShell. — Suggested fix: the project non-negotiables in config.json could declare "decorative-by-default SVG libraries may justifiably suppress lint/a11y/noSvgWithoutTitle with an inline biome-ignore" so future Executors/Critics don't burn time relitigating it.
- [integrator 1.1] Integrator template's master-dirty-allowlist enumerates only `.claude/orchestrate-roadmap/state.json` and `runner-book.md`, but `skill-friction.md` is also an actively-mutated orchestrator-state file (the integrator template itself instructs sub-agents to append to it). A strict reading would HALT the merge on a clean ff-eligible branch. — Suggested fix: extend the allowlist to include `.claude/orchestrate-roadmap/skill-friction.md` (and ideally any file under `.claude/orchestrate-roadmap/**`), since the orchestrator owns the entire directory.
- [reflection 1.1] Orchestrator's reflection prompt pre-framed SOFT-OBSERVATIONS as a "biome auto-formats out-of-scope files" pattern, but the actual Critic findings were about CSS-bundle wiring, pre-existing committed-file formatting, and an a11y rule conflict — Reflection had to ignore the suggested framing to extract the real cross-phase lesson. — Suggested fix: orchestrator should pass the raw Critic SOFT-OBSERVATION text verbatim and let Reflection classify, rather than pre-summarizing observations into a candidate pattern the Reflection then has to evaluate-or-override.
