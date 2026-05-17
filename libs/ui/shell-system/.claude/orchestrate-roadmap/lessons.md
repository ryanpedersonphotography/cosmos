# Lessons — orchestrate-roadmap e2e-harness-extraction run

**Run:** e2e-harness-extraction (`docs/roadmap-e2e-harness.md`)
**Skill version:** v3.1

One-line lessons captured by the Reflection sub-agent after each phase merges. These are the durable takeaways — what we now know that we didn't going in. Distinct from `friction-notes.md` (in-run execution context) and `skill-friction.md` (orchestrator/template observations).

## Format

```
## [Phase <id>] <lesson title>
**Classification:** template-issue | spec-issue | repo-state | external-tooling | other
**Lesson:** <one or two sentences>
**Root-cause key:** <short slug used as failure_patterns[].pattern key in state.json>
```

## Lessons

## [Phase 1.1] 500-LOC re-decomposition trigger is jointly unsatisfiable with the per-route Files-to-edit list
**Classification:** spec-issue
**Lesson:** When a spec pairs a hard LOC re-decomposition trigger with a per-route/per-file Files-to-edit list whose minimal correct implementations sum past the trigger, the LOC bar is effectively obsolete and later phases should ignore it (or apply a much looser multiple, e.g. >5× soft) rather than burn a decomposition cycle on structural baseline cost. Phase 1.1 landed at 1538 src-LOC (3.08× the >500 trigger) with no premature abstraction; Phase 1.2 will grow harness wiring further as 11 specs migrate.
**Root-cause key:** spec-loc-budget-contradicts-per-route-requirements

- **1.1** (phase-issue, commit 03a5685): Spec's "hard re-decomposition >500 src-LOC" trigger is jointly unsatisfiable with its per-route Files-to-edit list; Phase 1.2 should expect harness LOC growth and not treat 500 as a real trigger.
- **1.2** (non-issue, commit 6eb014b): When 1.1's harness routes mount the actual library surface (not demo-style polish), spec migrations cost 0 src-LOC — byte-identical assertions + consumer-stable library design let 11 specs port without any route- or spec-side adaptation; future migration-style phases should not pre-budget route growth.
- **1.3** (non-issue, commit d9fd179): Deletion phases that remove a consumer workspace must pre-grep `tests/` (especially invariant/architecture tests) and `src/` for hard-coded paths to the deletion target; include those test files in the spec's Files-to-edit list up-front, otherwise the Executor will (correctly) extend scope at execution time to keep `pnpm test` green, and the Critic will (correctly) flag it as scope-deviation soft-observation.
