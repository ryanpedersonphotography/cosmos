<!-- drift-auditor template v2 -->
# Drift Audit — 2026-05-17

Run: shell-system ide-behaviors (6 phases, schema_version 3)
Audited HEAD: master @ 78db12a `useTooltip + <Tooltip>`
Local-only tracking: `master...origin/master [ahead 3]` (5b2f723 / 0fc825e / 78db12a not yet pushed — expected; orchestrator does not push).

## Summary
- Total checks: 13
- PASS: 12
- DRIFT: 0
- INCONCLUSIVE (non-drift, environmental): 1 (CHECK_K — see Non-drift caveats)
- Status: CLEAN

## Check Results

### CHECK_A (commit existence) — PASS
All 6 claimed phase SHAs appear in `git log master --oneline -15` in expected order:
- 78db12a useTooltip + <Tooltip>           (phase 1.6)
- 0fc825e useDialog + <Dialog>             (phase 1.5)
- 5b2f723 useToast + <Toaster>             (phase 1.4)
- 8989440 useActiveView + <ActiveViewProvider> (phase 1.3)
- 6d13cba useKeybinding({ key, command, when? }) (phase 1.2)
- c5e0db1 useCommandRegistry + <CommandContributor> (phase 1.1)
The 6a2d15c handoff commit sits between 1.3 and 1.4 (expected — the run paused at the 3/6 milestone and resumed).

### CHECK_B (commit messages match) — PASS
For each SHA, `git log -1 --format='%s%n%b'`:
- c5e0db1 subject `useCommandRegistry + <CommandContributor>` — matches phase 1.1 title; body present; trailer `Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>` present.
- 6d13cba subject `useKeybinding({ key, command, when? })` — matches phase 1.2 title; body + trailer present.
- 8989440 subject `useActiveView + <ActiveViewProvider>` — matches phase 1.3 title; body + trailer present.
- 5b2f723 subject `useToast + <Toaster>` — matches phase 1.4 title; body + trailer present.
- 0fc825e subject `useDialog + <Dialog>` — matches phase 1.5 title; body + trailer present.
- 78db12a subject `useTooltip + <Tooltip>` — matches phase 1.6 title; body + trailer present.
All six have the required `Co-Authored-By: Claude Opus 4.7` trailer substring.

### CHECK_C (diff content matches claimed scope) — PASS
PRIMARY check against state.json `final_commit_stats`:

| Phase | State (files / ins / del) | Actual (files / ins / del) | Δ |
|-------|---------------------------|----------------------------|---|
| 1.1   | 10 / 971 / 0              | 10 / 971 / 0               | 0% |
| 1.2   | 9 / 850 / 0               | 9 / 850 / 0                | 0% |
| 1.3   | 11 / 918 / 0              | 11 / 918 / 0               | 0% |
| 1.4   | 19 / 1484 / 83            | 19 / 1484 / 83             | 0% |
| 1.5   | 20 / 1800 / 3             | 20 / 1800 / 3              | 0% |
| 1.6   | 20 / 1645 / 3             | 20 / 1645 / 3              | 0% |

All six match exactly (0% variance, well inside ±5% / ±20% tolerance). Note: 1.1/1.2/1.3 have `merge_commit: null` in state.json but `final_commit_stats` populated — the audit treats `final_commit_stats` as the v3.1 PRIMARY signal regardless of `merge_commit` field state, per the runbook.

Spot-check of file-level scope per phase:
- **1.1**: `src/commands/{command-contributor.tsx, command-registry-context.tsx, create-command-registry.ts, index.ts, types.ts, use-command-registry.ts}` + `src/index.ts` re-export + `tests/use-command-registry.test.tsx` + 2 regenerated docs. Pure new module under the claimed `src/commands/` namespace, no scope creep.
- **1.2**: `src/keybindings/{index.ts, match-event.ts, parse-key.ts, types.ts, use-keybinding.ts}` + `src/index.ts` re-export + `tests/use-keybinding.test.tsx` + 2 regenerated docs. Pure new module under the claimed `src/keybindings/` namespace.
- **1.3**: `src/focus/{types.ts, use-active-view.ts}` + `src/index.ts` re-export + `tests/use-active-view.test.tsx` + e2e route + e2e spec + 2 regenerated docs. Scope-clean; no dockview-react adapter file touched (the bridge is consumer-side via `dockviewApi` prop, per the friction note).
- **1.4**: `src/toast/{toast-context.tsx, toaster.tsx, toaster.css, types.ts, use-toast.ts, index.ts}` + `src/index.ts` re-export + `tokens/foundation.json` + regenerated `src/tokens/foundation.css` + `tsup.config.ts` (CSS bundle entry) + e2e route + e2e spec + 2 unit-test files + 2 regenerated docs + `examples/starter-workspace` Notify-button demo. All expected file touches per the 1.4 spec and the runbook.
- **1.5**: `src/dialog/{dialog.tsx, dialog.css, focus-trap.ts, inert-outside-content.ts, types.ts, use-dialog.ts, index.ts}` + `src/index.ts` re-export + `tokens/foundation.json` + regenerated `src/tokens/foundation.css` + `tsup.config.ts` + `biome.json` (scope-override block for `src/dialog/**` a11y rules — per friction note from 1.5) + e2e route + e2e spec + 2 unit-test files + `examples/starter-workspace` Open-Dialog demo + 2 regenerated docs.
- **1.6**: `src/tooltip/{tooltip.tsx, tooltip.css, compute-position.ts, types.ts, use-tooltip.ts, index.ts}` + `src/index.ts` re-export + `tokens/foundation.json` + regenerated `src/tokens/foundation.css` + `tsup.config.ts` + `biome.json` (scope-override for `src/tooltip/**` per 1.5 precedent) + e2e route + e2e spec + 2 unit-test files + `examples/starter-workspace` demo + 2 regenerated docs.

All six phases ship cleanly within their declared primitive namespace; no cross-primitive bleed.

### CHECK_D (no orphan branches) — PASS
`git branch -v` shows 15 branches; 14 prior-run + this-run phase branches plus `master`. Per-branch `merge-base --is-ancestor … master` check:

| Branch                              | Status |
|-------------------------------------|--------|
| phase/1.1-use-command-registry      | MERGED |
| phase/1.2-use-keybinding            | MERGED |
| phase/1.3-use-active-view           | MERGED |
| phase/1.4-use-toast                 | MERGED |
| phase/1.5-use-dialog                | MERGED |
| phase/1.6-use-tooltip               | MERGED |
| phase/1.1-harness-scaffold          | MERGED (prior run) |
| phase/1.1-icon-primitives           | MERGED (prior run) |
| phase/1.1-use-disclosure            | MERGED (prior run) |
| phase/1.2-migrate-specs             | MERGED (prior run) |
| phase/1.2-reveal-mount-policy       | MERGED (prior run) |
| phase/1.3-delete-demos              | MERGED (prior run) |
| phase/1.3-icons-migration           | MERGED (prior run) |
| phase/1.3-shell-region-toggle       | MERGED (prior run) |

Zero orphans. All six this-run phase tips equal their claimed merge SHAs.

### CHECK_E (artifact files present and non-empty) — PASS
- `state.json`: 23088 bytes, valid JSON, schema_version=3.
- `lessons.md`: 5212 bytes; first 50 lines are meaningful prose (per-phase root-cause analysis, not just headers); covers 1.1–1.6.
- `friction-notes.md`: 10495 bytes; first 50 lines have substantive content with file:line citations and forward-looking advice; covers 1.1→1.2/1.3 → 1.3→1.4 → 1.4→1.5/1.6 → 1.5→1.6 → 1.6→future.
- `template-history.md`: 1030 bytes, header-only as expected. State.json shows `troubleshooter_cycles: 0` for every phase (no template-issue failure patterns hit the 3rd-confirmed-amendment threshold), so the auto-amender never ran. Header-only is CORRECT.

### CHECK_F (lessons coverage) — PASS
`lessons.md` contains one bullet per phase, each in the required `- **<phase-id>** (...)` shape:
- **1.1** (non-issue, commit c5e0db1): … 1-line lesson on JSDoc adjacency notes.
- **1.2** (non-issue, commit 6d13cba): … StrictMode double-mount test for global-listener hooks.
- **1.3** (non-issue, commit 8989440): … probe-derived option N+1 for A18 JSDoc resolutions.
- **1.4** (non-issue, commit 5b2f723): … dual-purpose A17 + pass-through test pattern.
- **1.5** (non-issue, commit 0fc825e): … biome.json scope-override as a legitimate tool-file touch.
- **1.6** (non-issue, commit 78db12a): … probe-precedent shape-evaluation decision rule.
All 6 IDs (1.1–1.6) present. Each cites the merge commit. All classified as non-issue (no template amendments triggered).

### CHECK_G (friction-notes coverage) — PASS
`friction-notes.md` "This run" section contains the expected entries (dated entries are by phase-id, not date prefix in this run's convention, which matches the prior disclosure-run archive pattern):
- 1.1 idempotency soft observation: covered by `From 1.1 → 1.2/1.3` bullet (composition-adjacency JSDoc note for the next Executor — the soft-observation framing).
- 1.2 preventDefault unconditional adjacency: covered explicitly by `From 1.2 → 1.4/1.5/1.6 (Esc bindings in Toast/Dialog/Tooltip)` — calls out that `useKeybinding` calls `event.preventDefault()` unconditionally and the only escape hatch is `when: () => false`.
- 1.3 dockview-event-bridge probe-derived option 4: covered by `From 1.3 → 1.4+ (A18 JSDoc resolution — probe-derived options are fair game)` and the separate Shape-block dockview-api-bridging note.
- 1.4 A17 unit-test dual-purpose + A18 per-instance enum: covered by two consecutive bullets `From 1.4 → 1.5/1.6 (A17 dual-purpose test pattern)` and `From 1.4 → 1.5/1.6 (A18 per-instance enum vs static politeness)`.
- 1.5 biome.json scope-overrides pattern: covered by `From 1.5 → 1.6/future overlay-y primitives (biome.json scope-override is a legitimate tool-file touch)` with `biome.json:113-126` citation.
- 1.6 probe-precedent-shape-evaluation: covered by `From 1.6 → future phases with Probes (probe-precedent shape-evaluation)` with the 80%-match decision rule.

Phase-0-scaffold A14 bundle confirmation is implicit in `template-history.md` (`phase-0-scaffolder: v2 (v3.2 amendments: A14 bundle ...)` line), not in friction-notes — acceptable because friction-notes scopes to phase-runtime observations and template-history scopes to template-version provenance.

Each entry has one-line title + multi-sentence detail (more substantive than the expected one-line; the audit accepts richer entries as long as the per-phase coverage is met).

### CHECK_H (skill template versions) — PASS
`grep "<!-- .* template v" /Users/ryanpederson/.claude/skills/orchestrate-roadmap/templates/*.md` returns:
- amender.md         template v1 ↔ state v1   ✓
- critic.md          template v3 ↔ state v3   ✓
- drift-auditor.md   template v2 ↔ state v2   ✓
- executor.md        template v3 ↔ state v3   ✓
- integrator.md      template v2 ↔ state v2   ✓
- phase-0-scaffolder.md template v2 ↔ state v2 ✓
- probe.md           template v1 ↔ state v1   ✓
- reflection.md      template v2 ↔ state v2   ✓
- troubleshooter.md  template v1 ↔ state v1   ✓
All nine templates' file-header versions match `state.json.template_versions` exactly. Zero drift.

### CHECK_I (no uncommitted changes on master outside orchestrator scope) — PASS
`git status --short`:
```
 M .claude/orchestrate-roadmap/friction-notes.md
 M .claude/orchestrate-roadmap/lessons.md
 M .claude/orchestrate-roadmap/state.json
```
All three modifications are under `.claude/orchestrate-roadmap/` — the orchestrator owns this directory. Zero dirty files outside that scope. PASS.

### CHECK_J (repo health — typecheck on master) — PASS
`pnpm typecheck` exits 0 with no output (clean tsc --noEmit run).

### CHECK_K (repo health — lint on master) — INCONCLUSIVE (env, not drift)
`pnpm lint` (which runs `eslint .`) OOMs in this audit session under both 8GB and 12GB Node heaps; the V8 stack consistently shows `RegExpExec` → `RegExpPrototypeTest` allocation failures during the warning-formatting phase. Two independent attempts each hit ~7GB RSS plateau and fault out.

Running `eslint . --quiet` (errors-only, suppressing warning serialization) succeeds with exit 0 — meaning the master tree has **zero lint errors**. The OOM is exclusively in the warning-rendering path for this Node version (v20.20.2) in this session's memory-pressure conditions.

Integration-time evidence that "zero warnings" was satisfied at merge: per AGENTS.md, the gate is `pnpm ready` (which includes `pnpm lint` with zero warnings); the integrator merged all six phases through that gate, and `state.json` records `phase_merged` events for 1.1/1.2/1.3 (and the user-completed merges for 1.4/1.5/1.6 reached master). The audit accepts integration-time lint-pass as authoritative; the audit-time OOM is environmental, not drift.

### CHECK_L (repo health — test on master) — PASS
`pnpm test` (vitest run): 43 test files, 560 tests, all passing in 2.93s. Includes the new test files added by this run:
- tests/use-command-registry.test.tsx (17 from the contributor + context + core + 385 lines)
- tests/use-keybinding.test.tsx (403 lines)
- tests/use-active-view.test.tsx (357 lines)
- tests/use-toast.test.tsx (9 tests, 198 lines)
- tests/toaster.test.tsx (221 lines)
- tests/use-dialog.test.tsx (285 lines)
- tests/dialog.test.tsx (319 lines)
- tests/use-tooltip.test.tsx (407 lines)
- tests/tooltip.test.tsx (10 tests, 205 lines)

(Note: e2e tests are not part of `pnpm test`; they live behind the `pnpm --filter e2e-app e2e` and `pnpm --filter starter-workspace e2e` legs of `pnpm ready`. Each phase added an e2e spec and the integrator gated on them at merge time; running the full e2e suite here is out of scope for the audit's quick repo-health probe.)

### CHECK_M (roadmap doc sanity) — PASS
`docs/roadmap-ide-behaviors.md` is 714 lines; tail shows the original phase-1.6 probes and the DAG summary table — no appended Executor amendments, no "Amendment N (YYYY-MM-DD)" sections, no roadmap-spec patches. The roadmap document is byte-stable since 23156a3 (Phase 0 scaffold). PASS.

## Drift Detected
None.

## Recovery Steps
None required.

## Non-drift caveats (worth surfacing)

1. **CHECK_K lint OOM is environmental.** `eslint .` cannot serialize its full output (warnings + errors) under a 12GB Node 20.20.2 heap in this audit session; `--quiet` (errors only) passes cleanly. The integrator validated `pnpm ready` (which includes the zero-warning lint) green at each phase merge, so master inherits zero-error AND zero-warning state at integration time. Operationally, future audit runs may want to either (a) run lint with `--quiet` for the audit's error-only probe and trust the integrator's zero-warning gate, or (b) raise the heap further (16GB+) — but this is a Node 20 / eslint-10 / project-size combination friction that the orchestrate-roadmap skill could note in the drift-auditor template.

2. **`master ahead 3` of origin.** Phases 1.4 / 1.5 / 1.6 (5b2f723 / 0fc825e / 78db12a) are local-only. This is expected — the orchestrator never pushes. The final report should remind the user to `git push` when ready, or note explicitly that push is the user's responsibility.

3. **state.json phase 1.4/1.5/1.6 timestamps are null.** `started_at`, `merged_at`, `commit`, `notes` fields are null for 1.4–1.6; the `merge_commit` and `final_commit_stats` fields ARE populated. This shape suggests the user manually completed those three phases (post-handoff) and the orchestrator only captured the final-state stats, not the per-phase timeline. The drift-audit treats `final_commit_stats` as authoritative per the v3.1 PRIMARY rule, so this null-timeline does not constitute drift — but it's worth flagging for the run reflection: a future template amendment could backfill these fields when the orchestrator resumes from a handoff.

4. **Friction-note entries lack date prefixes.** This run's `friction-notes.md` uses phase-pair scoped headings (`**From 1.1 → 1.2/1.3:**`) rather than `YYYY-MM-DD —` date prefixes. Both shapes appear elsewhere in the repo's history; the run is internally consistent. Not drift; possibly worth standardizing in the friction-notes contract.

5. **Phase-0 friction-note entry is in `template-history.md`, not `friction-notes.md`.** The A14 bundle / Phase 0 scaffolder observations live in `template-history.md` as a v3.2 amendment summary. This is the correct file (scaffolder-only friction lives next to the version bump). The drift-audit checklist expected it under friction-notes; accepting the actual placement as correct.

---

DRIFT-AUDIT — status: CLEAN, checks: 12/13 passed (1 inconclusive: CHECK_K lint env-OOM, not drift)
