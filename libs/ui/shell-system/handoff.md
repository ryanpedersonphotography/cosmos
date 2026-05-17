**Status:** Next candidate is **e2e-harness extraction** (decouple e2e specs from the bloated demo apps into a thin test harness). Scaffold + run via `/orchestrate-roadmap` v3.1 has NOT started; this is the handoff to a fresh agent to do that scaffolding and kick off the run. Icons run (Phase 1.1 + 1.3) is complete and pushed — see `RUN-COMPLETE.md` — and is **deferred from active scope**, not stale. v3.1 skill amendments are applied and pushed (commit `546e67d`).
**Last updated:** 2026-05-17

## Goal

Run a focused orchestrate-roadmap candidate that:
1. **Audits** the 14 e2e specs currently held captive in three bloated demo apps (`examples/ide-demo`, `examples/story-workspace`, `examples/db-explorer`).
2. **Extracts** library-feature e2e specs into a thin test harness (a vite app whose only job is to host test scenarios, no demo polish, no fake tools).
3. **Archives or deletes** the three demos once their tests migrate; keeps `examples/starter-workspace` (247 LOC) as the canonical minimal-consumer reference.
4. **Validates v3.1 skill amendments** in their first real run — specifically `templates/phase-0-scaffolder.md` (A12, never been used) and Executor-commits-before-GREEN (A3, never been exercised).

Scope is intentionally narrow. Not in scope: Disclosure, IDE-Style Behaviors, MCP Server, or any other library feature work. Those are paused until the harness lands.

## Where things stand

### On-disk artifacts (already committed + pushed; master @ `546e67d`)
- `/Users/ryanpederson/Cosmos/shell-system/RUN-COMPLETE.md` — Icons-run final report. Read for context on what `/orchestrate-roadmap` does + the v3.1 amendments it accumulated.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/skill-amendments.md` — the 13 v3.1 amendments. A1–A12 + R1 applied; A13 deferred to v3.2.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/template-history.md` — per-amendment records with source observations + diffs.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/skill-friction.md` — 13 beta-mode observations from the Icons run.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/drift-audit.md` — CLEAN 13/13 audit of the Icons run.
- `~/.claude/skills/orchestrate-roadmap/` — v3.1 skill source. Templates v2 across executor/critic/integrator/reflection/drift-auditor; new `templates/phase-0-scaffolder.md` v1; SKILL.md amended. Skill dir is NOT a git repo; template-history.md is the canonical change record.

### The e2e specs to be triaged (14 total)
```
ide-demo/e2e/           — 7 specs (dock-surface-replace, icons, panel-context-menu, smoke, styles, themes, tool-catalog)
story-workspace/e2e/    — 6 specs (context-menu, corruption-recovery, empty-panel, smoke, story-switcher, workspace-shapes)
db-explorer/e2e/        — 1 spec (smoke)
starter-workspace/e2e/  — 1 spec (smoke) — STAYS, not in extraction scope
```

### Working assumption: per-spec triage
Each spec falls in one of three buckets — confirm by reading each file:
- **MIGRATE to harness** (tests a shipped library feature): likely all 6 of `ide-demo`'s feature specs + 4–5 of `story-workspace`'s feature specs (everything except smoke). ~10 specs.
- **DELETE** (only tests "the demo app boots and looks reasonable"): the 3 `smoke.spec.ts` files in the three doomed demos. ~3 specs.
- **MOVE to vitest** (doesn't need a real browser; jsdom suffices): a candidate is `ide-demo/e2e/icons.spec.ts` if it only asserts svg/size/currentColor (already proven by `tests/icon-primitives.test.tsx` in jsdom). Audit-time decision. ~0–2 specs.

### Existing handoffs / prior context
- `RUN-COMPLETE.md` — Icons run final report. Read this first if you're new.
- `.claude/orchestrate-roadmap/skill-amendments.md` — v3.1 changes. Read sections A3, A10, A12 for what's first-use this run.

## Resume instructions

A fresh agent picking this up should:

1. **Read this handoff.**

2. **Skim `RUN-COMPLETE.md`** to understand `/orchestrate-roadmap` mechanics + Icons-run outcomes. Skim `.claude/orchestrate-roadmap/skill-amendments.md` to understand what changed in v3.1.

3. **Confirm session CWD is `/Users/ryanpederson/Cosmos/shell-system`** and `git log -1 --oneline` reads `546e67d Document orchestrate-roadmap v3.1 amendments`. `git status` should be clean.

4. **Audit the 14 e2e specs.** For each, decide MIGRATE / DELETE / MOVE-TO-VITEST. Write the audit to `.claude/orchestrate-roadmap/e2e-extraction-audit.md`. Use the working assumption above as starting bias but verify by reading each spec.

5. **Surface the open decisions to the user** (see "Decisions awaiting user" below) using AskUserQuestion. Don't proceed to scaffolding without answers — these shape the Phase 0 output.

6. **Scaffold the Phase 0 sub-roadmap** using `~/.claude/skills/orchestrate-roadmap/templates/phase-0-scaffolder.md`. This is the **first use** of template A12 — dispatch via Agent with the full claim-verification clause and design-grounds drop reasoning. Emit:
   - `docs/roadmap-e2e-harness.md` — the sub-roadmap with per-phase Files-to-edit, Files-NOT-to-touch, Design constraints, Verification.
   - `.claude/orchestrate-roadmap/state.json` — pre-initialized with the extraction phases (suggest: 2.1 audit-doc + harness scaffold, 2.2 per-spec migration, 2.3 archive/delete + config cleanup; orchestrator can re-decompose if scaffolder finds a better shape).
   - Fresh `friction-notes.md` / `lessons.md` / `skill-friction.md` / `runner-book.md` / `template-history.md` for this run (the Icons-run artifacts archive — move them under `.claude/orchestrate-roadmap/icons-run-archive/` first to preserve, or rename them in place; **default: preserve under archive subdir** so the new run starts clean).
   - Keep `config.json` policy: `beta_mode: true`, `gemini_consult_before_unfixable: true`, stall watchdog at 25 min.

7. **Pre-flight commit the Phase 0 scaffold artifacts** (drift-fix patterns from Icons run apply here too).

8. **Invoke `/orchestrate-roadmap`.** This is the **first real run of v3.1** — keep beta_mode on, watch for new skill-friction observations especially around:
   - `templates/phase-0-scaffolder.md` (A12) — did it generalize? Does it need its own template-issue amendment for v3.2?
   - Executor commits before GREEN (A3) — does the commit message HEREDOC work cleanly across the per-spec migration phases?
   - `final_commit_stats` capture (A10) — does the Integrator template's Step 5b actually fire? Does CHECK_C's tightened ±5% hold?
   - The Critic precondition check (A6) — never triggers if A3 works, but if it does, Critic should route to legacy fallback gracefully.

9. **Monitor.** Wall-clock estimate is moderate (3 phases × ~30 min each, plus drift audit) but the spec-migration phase could be small parallel chunks if the Executor decomposes. Stall watchdog at 25 min.

10. **Post-run beta loop.** Same as Icons run: read `.claude/orchestrate-roadmap/skill-friction.md`, propose `skill-amendments.md` for v3.1 → v3.2, user approves, apply.

11. **After harness + extraction lands**, the original "next candidate" question reopens: Disclosure (recommended), IDE-Style Behaviors, or MCP Server. Not in scope for this handoff.

## Decisions awaiting user

These are genuine forks the next agent should AskUserQuestion before scaffolding. Defaults noted.

1. **Harness location.** `tests/e2e-app/` (treats it as test infrastructure, not an example) vs `examples/test-harness/` (treats it as a thin example). **Default: `tests/e2e-app/`** — it's infrastructure, not a consumer reference; mixing it with `examples/` invites future polish drift.
2. **Per-spec triage results.** The audit (resume step 4) produces a table; user reviews + approves the MIGRATE/DELETE/MOVE-TO-VITEST decisions before scaffolding. **Default: ship the audit's recommendation as-is unless user redirects.**
3. **Disposition of the three demos** after extraction completes. Options:
   - **Archive** to `examples/_archive/{ide-demo,story-workspace,db-explorer}/` — preserved for reference, removed from `pnpm ready` / dev-server cheat sheet / Playwright filter targets.
   - **Delete** entirely — user has signaled willingness ("when we hit the mature stopping point, build from scratch") and the archive path adds clutter.
   - **Default: DELETE.** User explicitly preferred rebuild-when-ready over preserve-as-reference. Git history retains them if anyone needs to look. If the user has any "issues I noticed in the demos" notes to capture before deletion, do that in `docs/demo-issues-for-rebuild.md` first.
4. **Keep db-explorer's smoke spec?** It tests "db-explorer app boots" — pointless once db-explorer is deleted. **Default: DELETE alongside the app.**
5. **Naming for the extraction roadmap phases.** Suggest `2.1 / 2.2 / 2.3` to continue the Icons run's numbering, OR start fresh at `1.1`. **Default: `1.1 / 1.2 / 1.3`** — it's a new roadmap doc (`docs/roadmap-e2e-harness.md`), not a continuation; fresh numbering matches the file scope.

## Friction / lessons

Carry-forward from the Icons run that applies here:

- **v3.1 amendments are untested in a real run.** This is the first real run that exercises A12 (`phase-0-scaffolder.md`), A3 (Executor-commits-before-GREEN), A10 (`final_commit_stats`). Keep `beta_mode: true` and watch the skill-friction log closely. If A3's commit-before-GREEN has a subtle bug (empty diff handling, the renumbered Step 12 friction-capture interaction), you'll find out here.
- **The library is consumer-stable by design.** When the e2e specs migrate from demo apps to harness, the test ASSERTIONS shouldn't change at all — only the harness around them. If you find yourself rewriting test logic, you're doing it wrong: copy the spec, swap the navigation target, done.
- **Demos are filler, not the product.** User feedback on the three doomed demos: "way too much code," "swap window doesn't do anything," "update editor doesn't do anything," "fail with good intentions." Do NOT try to "fix" the demos during extraction. They are leaving. The extraction is about freeing the e2e tests, not improving the demos.
- **`starter-workspace` (247 LOC) is the LOC bar** for the harness app. If the harness ends up > 500 LOC, you're inventing complexity. Each route should be the minimum library surface needed to run its scenario.
- **Phase 0 source-doc drift caught in Icons run** — apply the same pre-publish grep-verification rules from A11 (`references/roadmap-conventions.md`'s "Pre-publish authoring rules"). Don't trust any file path you didn't grep for.
- **`pnpm <script>` collision** (A2). If you write any new `predev` / `dev` / build script invocations, use `pnpm run <script>` to avoid the `pnpm docs` / `npm docs` hijack.
- **Worktree allowlist** (A4). Integrator now allows ANY file under `.claude/orchestrate-roadmap/**` to be dirty on master at merge time — orchestrator owns the directory. R1 (biome.json ignores it) means biome won't fight orchestrator state edits.

Carry-forward NOT applicable: nothing about icons-specific tsup wiring (A11's CSS-bundle rule) — extraction doesn't ship new primitives.

## Status snapshot

```
master:                       546e67d (pushed, in sync with origin/master)
working tree:                 clean
last completed run:           Icons (Phase 1.1 + 1.3 + v3.1 beta loop). See RUN-COMPLETE.md.
icons-run status:             DEFERRED, NOT stale. All commits land; this candidate is paused, not abandoned.
next candidate:               e2e-harness extraction
new roadmap doc to author:    docs/roadmap-e2e-harness.md (does NOT exist yet)
target harness location:      tests/e2e-app/ (default; user may redirect to examples/test-harness/)
demos to extract from:        examples/{ide-demo,story-workspace,db-explorer}
demos to preserve:            examples/starter-workspace (canonical minimal-consumer reference, untouched)
e2e specs total:              14 (7 ide-demo + 6 story-workspace + 1 db-explorer)
e2e specs estimate to migrate: 8-10 (library-feature specs)
e2e specs estimate to delete: 3-4 (smoke + irrelevant)
e2e specs candidate for vitest: 0-2 (audit-time decision)
demos disposition default:    DELETE post-extraction (user-signaled rebuild-when-ready)
skill version:                v3.1 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v1; troubleshooter v1, probe v1, amender v1)
skill in git:                 NO (~/.claude/skills/ is not a repo); template-history.md in shell-system is canonical change record
deferred:                     A13 (auto-amend trigger refinement). Hold for v3.2 after this run validates A7+A8.
beta_mode:                    must stay TRUE for this run (validates v3.1 amendments in their first real exercise)
artifacts-dir archiving:      Icons run artifacts (skill-friction/lessons/friction-notes/runner-book/template-history) move to .claude/orchestrate-roadmap/icons-run-archive/ before fresh files emit for the harness run
pre-run drift fix:            none needed; master is green per Icons-run drift audit
operational caveats:          NODE_OPTIONS=--max-old-space-size=8192 for pnpm lint (already in config.json:17); pnpm ready ~30s; biome ignores .claude/orchestrate-roadmap/** since commit 20ea637
phase branches preserved:     phase/1.1-icon-primitives, phase/1.3-icons-migration (do not delete)
phase worktrees preserved:    .claude/worktrees/phase-1.1-icon-primitives, .claude/worktrees/phase-1.3-icons-migration (remove with git worktree remove if cleaning)
```
