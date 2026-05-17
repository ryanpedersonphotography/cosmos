# Drift Audit — 2026-05-17

## Summary
- Total checks: 13
- PASS: 12
- DRIFT: 1
- Status: DRIFT-DETECTED

## Check Results

### CHECK_A (commit existence) — PASS
`git log master --oneline -15` shows all four expected commits in the expected order:
- 03a5685 Phase 1.1 fix: replace undefined --shell-fg-3-color with resolving token
- 07aea9e Harness scaffold + composition smoke (Phase 1.1 GREEN, sub-commit)
- 6eb014b Migrate 11 specs into harness routes (Phase 1.2)
- d9cb0c3 Phase 1.3 prep: capture demo-issues-for-rebuild.md punch-list
- d9fd179 Delete three demos and prune references (Phase 1.3 HEAD)
Plus 3 orchestrator-state documentation commits (41e3da9, dedcfcb, d9e44cc) + Phase 0 scaffold (437c6f1), as expected per state log.

### CHECK_B (commit messages) — PASS
- 03a5685 subject: "Phase 1.1 fix: replace undefined --shell-fg-3-color with resolving token". Body cites Critic CHECK_4c, swap to --shell-border-color, demo precedent at examples/story-workspace. Co-Authored-By trailer PRESENT.
- 07aea9e subject: "Harness scaffold + composition smoke". Body cites Phase 1.1, tests/e2e-app/ scaffold, six .shell-region-* classes assertion. Co-Authored-By trailer PRESENT.
- 6eb014b subject: "Migrate 11 specs into harness routes". Body cites Phase 1.2, 12/12 e2e green, byte-identical assertions. Co-Authored-By trailer PRESENT.
- d9fd179 subject: "Delete three demos and prune references". Body cites Phase 1.3, examples/{ide-demo,story-workspace,db-explorer} removal, AGENTS.md / README.md / ARCHITECTURE.md / ROADMAP.md / docs prunes. Co-Authored-By trailer PRESENT.
- d9cb0c3 subject: "Phase 1.3 prep: capture demo-issues-for-rebuild.md punch-list". Body cites user-flagged broken gestures, rebuild punch-list. Co-Authored-By trailer PRESENT.

### CHECK_C (diff content matches claimed scope) — PASS
- Phase 1.1: `diff --shortstat 437c6f1..03a5685` = 27 files, +1769, -6 → EXACT match to state {27,1769,6}.
  - Spot-check: `tests/e2e-app/{package.json, playwright.config.ts, src/main.tsx, src/routes/harness-composition.tsx, e2e/harness-composition.spec.ts, README.md}` all created; `pnpm-workspace.yaml` + `package.json` `ready` updated. Scope matches spec.
- Phase 1.2: `diff --shortstat 41e3da9..6eb014b` = 11 files, +1618, -0 → EXACT match to state {11,1618,0}.
  - Spot-check: 11 new spec files under `tests/e2e-app/e2e/` (context-menu, corruption-recovery, dock-surface-replace, empty-panel, icons, panel-context-menu, story-switcher, styles, themes, tool-catalog, workspace-shapes). Scope matches spec.
- Phase 1.3: `diff --shortstat dedcfcb..d9fd179` (combined prep + delete) = 105 files, +191, -8310 → EXACT match to state {105,191,8310}. Note: combined range captures BOTH d9cb0c3 (1f/+115/-0) AND d9fd179 (104f/+76/-8310) = 105f/+191/-8310. State's `final_commit_stats` represents the whole phase, not just the merge SHA.
  - Spot-check: `git ls-files examples/ide-demo|story-workspace|db-explorer` returns ZERO tracked files (deletion verified). `examples/starter-workspace/` and `examples/db-explorer/`, `examples/ide-demo/`, `examples/story-workspace/` only persist as gitignored leftover build directories (dist/, node_modules/, test-results/) — these are correctly NOT tracked. `tests/architecture-invariants.test.ts` + `tests/invariants.test.ts` updated to remove hard-coded ide-demo paths (matches d9fd179 body description and Reflection's lessons-key `deletion-phase-missing-pre-grep-of-test-paths`).

### CHECK_D (no orphan branches) — PASS
All five `phase/*` branches are ancestors of master:
- phase/1.1-harness-scaffold (03a5685) — MERGED
- phase/1.2-migrate-specs (6eb014b) — MERGED
- phase/1.3-delete-demos (d9fd179) — MERGED
- phase/1.1-icon-primitives (3e9f4aa) — MERGED (preserved Icons-run, per handoff)
- phase/1.3-icons-migration (61302d5) — MERGED (preserved Icons-run, per handoff)

### CHECK_E (artifact files present and non-empty) — PASS
- `.claude/orchestrate-roadmap/state.json` — 12484 bytes, valid JSON, schema_version 3.
- `.claude/orchestrate-roadmap/lessons.md` — 2465 bytes, has `- **1.1**`, `- **1.2**`, `- **1.3**` lines + a Phase 1.1 detailed section.
- `.claude/orchestrate-roadmap/friction-notes.md` — 5160 bytes, three Phase 1.1 entries (critic concern, soft observation, Reflection LOC-trigger note). No 1.2 or 1.3 entries (matches state's reflection.friction_note_added=false for those).
- `.claude/orchestrate-roadmap/template-history.md` — 1101 bytes (header + format guide + `(none yet — the post-run beta loop appends here)`). Header-only IS correct for this run because no `template_amended` events fired and `failure_patterns` is empty (no template-issue classifications hit auto-amend threshold).

### CHECK_F (lessons coverage) — PASS
lessons.md contains one bullet per phase:
- `- **1.1** (phase-issue, commit 03a5685): Spec's "hard re-decomposition >500 src-LOC" trigger is jointly unsatisfiable…`
- `- **1.2** (non-issue, commit 6eb014b): When 1.1's harness routes mount the actual library surface…`
- `- **1.3** (non-issue, commit d9fd179): Deletion phases that remove a consumer workspace must pre-grep `tests/`…`

### CHECK_G (friction-notes coverage) — PASS
Three Phase 1.1 entries with `## 2026-05-17 1.1 — <title>` headers (date prefix + phase tag + one-line title), as expected from Reflection's friction_note_added=true. No 1.2 or 1.3 entries (correctly absent per their non-issue classifications).

### CHECK_H (skill template versions) — PASS
All nine template version comments match state.json `template_versions` exactly:
- executor v2, critic v2, troubleshooter v1, integrator v2, reflection v2, probe v1, amender v1, drift-auditor v2, phase-0-scaffolder v1.

### CHECK_I (no uncommitted changes on master) — PASS
`git status --short` returns empty. State.json was committed in the orchestrator-state Document commits (41e3da9, dedcfcb, d9e44cc), so even the allowlisted .claude/orchestrate-roadmap/** path is clean. No dirty files anywhere.

### CHECK_J (typecheck) — PASS
`pnpm typecheck` exits 0 with no output (clean tsc --noEmit).

### CHECK_K (lint) — DRIFT (initially failed, resolved after `pnpm install`; lockfile drift discovered)
**Initial run:** `pnpm lint` FAILED with 5 errors + 4 warnings, ALL in `tests/e2e-app/src/routes/*.tsx`. Errors were `'DockviewApi' is an 'error' type that acts as 'any' and overrides all other types in this union type` (no-redundant-type-constituents). Warnings were `Unsafe return of type [any, any]` etc.

**Root cause:** `tests/e2e-app/node_modules/` did not exist on master HEAD. dockview-react was not symlinked into the e2e-app workspace, so TypeScript couldn't resolve `DockviewApi`, and type-aware ESLint surfaced the unresolved type as "error" union members. The orchestrator's worktree runs (e.g. `.claude/worktrees/phase-1.1-harness-scaffold/node_modules/.pnpm/dockview-react@6.2.2_react@19.2.6/`) DID have the dependency installed, which is why `pnpm ready` was reported green during execution. But on master after the merges, the workspace was never re-installed.

**Resolution attempted:** Ran `pnpm install`. Lint then passed clean. But `pnpm install` left `pnpm-lock.yaml` dirty with 102 deleted lines — stale entries for `examples/db-explorer` (and presumably ide-demo, story-workspace) that Phase 1.3 deleted from disk but did NOT prune from the lockfile. I reverted the lockfile change after verifying lint, so master is currently committed-clean again.

**Drift classification:** This is partial drift on TWO axes:
1. Phase 1.3's "prune references repo-wide" scope did NOT include re-running `pnpm install` to refresh pnpm-lock.yaml, so master ships a lockfile that still references deleted workspaces. Any fresh `pnpm install` from a clean clone will self-heal — but the lockfile is genuinely stale at the committed HEAD.
2. master's committed state cannot satisfy `pnpm lint` without first running `pnpm install` to populate the new `tests/e2e-app/` workspace's node_modules — this is true of any new workspace, but it means the state.json's "pnpm ready green" assertion on master post-merge is only true after a manual `pnpm install` step that nobody documented.

Severity: low. Self-healing. But it IS drift between state.json's implication ("ready is green on master") and master's actual fresh-clone behavior.

### CHECK_L (test) — PASS
`pnpm test` shows 31 test files, 408 tests, all passing in 2.23s. Matches state's "408/408 vitest tests pass" claim from Phase 1.3.

### CHECK_M (roadmap doc sanity) — PASS
`docs/roadmap-e2e-harness.md` is 238 lines. Header + 3 phase sections present. No Path B amendment appendices (correct — zero spec amendments occurred this run, all Troubleshooter cycles were Path A token swap).

## Drift Detected

**CHECK_K (lint / install state drift):**
- `pnpm-lock.yaml` at master HEAD (d9e44cc) still contains entries for the deleted workspaces (`examples/db-explorer`, presumably also `examples/ide-demo` and `examples/story-workspace`). `pnpm install` on a fresh clone removes ~102 lines from the lockfile, self-healing. Phase 1.3's prune scope should have included a lockfile refresh.
- `tests/e2e-app/node_modules/` is absent on master HEAD. `pnpm lint` (which uses type-aware ESLint via projectService) fails with 5 errors on `tests/e2e-app/src/routes/*.tsx` until `pnpm install` runs to symlink the workspace's dockview-react. Worktree runs were green because the worktree had been installed during scaffolding; master never was post-merge.

Neither breaks the build long-term — both self-heal on `pnpm install`. But they mean the committed master HEAD does NOT satisfy `pnpm ready` on a cold fresh-clone without an intermediate `pnpm install` step.

## Recovery Steps

For a clean post-run baseline (NOT REQUIRED for the orchestrator's "complete" claim, only for a tidy master):

```bash
cd /Users/ryanpederson/Cosmos/shell-system
pnpm install            # populates tests/e2e-app/node_modules, prunes pnpm-lock.yaml
git add pnpm-lock.yaml
git commit -m "chore: refresh pnpm-lock.yaml after Phase 1.3 demo deletions

Removes stale workspace entries for examples/{ide-demo,story-workspace,
db-explorer} deleted in d9fd179. Self-healed by 'pnpm install' on a
fresh checkout; this commit captures the canonical lockfile state.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
pnpm ready              # confirm full chain green on the committed state
```

The final report can either (a) note this drift as a follow-up cleanup for the user, or (b) be deferred until the cleanup commit lands.

## Non-drift caveats (worth surfacing)

- `state.json` is technically not dirty on master (orchestrator committed it via the d9e44cc state-doc commit), so the A4/R1 allowlist for `.claude/orchestrate-roadmap/**` wasn't even needed for this run's drift audit.
- `template-history.md` is header-only — CORRECT because `failure_patterns: []` is empty in state.json and no `template_amended` log entries exist. No template-issue classifications hit the auto-amend threshold this run; the post-run beta loop will append v3.2 records.
- `examples/{ide-demo,story-workspace,db-explorer}/` directories still exist on disk as gitignored stubs containing only `dist/`, `node_modules/`, `test-results/` (build artifacts from before the deletion). `git ls-files` confirms ZERO tracked files in any of those paths — the source-tree deletion is real. Not drift.
- Phase 1.3's `final_commit_stats` in state.json captures the COMBINED prep+delete diff (d9cb0c3 + d9fd179 = 105f/+191/-8310), not just d9fd179 alone (104f/+76/-8310). This matches the Integrator template's A10 contract (final stats for the phase, not the single SHA), and the user's phase prompt explicitly noted "preceded by d9cb0c3 punch-list commit". Not drift.
- No `gemini-consults/` files — correct, no Gemini fallback was triggered (Troubleshooter resolved Phase 1.1's CONCERN on first Path A attempt).
- No `remediation_to_verify` declaration was passed to this drift audit, so the REMEDIATION VERIFICATION section is intentionally absent.

DRIFT-AUDIT — status: DRIFT-DETECTED, failed: 1, summary: CHECK_K lint failed on cold master (tests/e2e-app/node_modules absent + pnpm-lock.yaml retains stale entries for deleted demo workspaces); both self-heal on `pnpm install` but Phase 1.3 prune scope should have included a lockfile refresh commit
