**Status:** IDE-Style Behavior Primitives **3 of 6 phases SHIPPED** to master (`useCommandRegistry` `c5e0db1`, `useKeybinding` `6d13cba`, `useActiveView` `8989440`). Run paused mid-flight at the 3/6 boundary for context-budget reasons — orchestrator burned through too much context running full doubled dispatch on 3 phases. Remaining 3 phases (1.4 Toast, 1.5 Dialog, 1.6 Tooltip) need a fresh session to ship. v3.3 first-real-run signals already captured: A18 escape hatch validated 7+ times across the 3 phases (zero troubleshooter cycles); verifier role 2/2 confidence on v3.4 amendment to make it conditional.
**Last updated:** 2026-05-17

## Goal

Resume the IDE-Style Behavior Primitives run by completing **Phases 1.4–1.6** (Toast, Dialog, Tooltip) in a fresh session. Each carries A17 (style-prop precedence) callouts and A18 spec-ambiguity forks per `docs/roadmap-ide-behaviors.md`. Strict-sequential per the run's DAG (all three depend on 1.1+1.2+1.3, already merged).

After 1.6 ships: drift audit + `RUN-COMPLETE.md` overwrite + post-run beta loop (the v3.4 amendment on conditional verifier is the headline item).

## Where things stand

### On-disk artifacts (committed + on master; not yet pushed to origin)

Master HEAD at `8989440`. 4 commits ahead of `origin/master` (`f26cedd`, `23156a3`, `c5e0db1`, `6d13cba`, `8989440` — five commits actually since `eebd8c5` was the prior handoff).

**Run artifacts at `.claude/orchestrate-roadmap/`:**
- `state.json` — phases 1.1/1.2/1.3 = `completed`; 1.4/1.5/1.6 = `pending` (all unblocked since deps satisfied); template_versions snapshot intact; reflection field populated for 1.1/1.2 (1.3 reflection in flight — see "Async tasks in flight" below).
- `friction-notes.md` — populated by 1.1+1.2 critics' SOFT-OBSERVATIONs that warranted cross-phase capture (the v3.3 first-real-run friction-notes propagate forward).
- `lessons.md` — three lessons (one per completed phase) chronological.
- `skill-friction.md` — CRITICAL for the post-run beta loop. Contains:
  - 11 source-doc claim verifications from Phase 0 (zero drift).
  - 8 template-friction observations from Phase 0 scaffold (A14 bundle confirmation).
  - **v3.4 amendment recommendation on conditional verifier** — 2/2 confidence after 1.1+1.2; in-flight invocation on 1.3 documented.
  - 1.1 soft observation on idempotency test gap (informational).
- `runner-book.md` — orchestrator's checklist for the run.
- `template-history.md` — empty (no auto-amendments fired this run; threshold is 3 confirmed template-issue rediscoveries, count remains 0).
- `disclosure-run-archive/` — prior Disclosure run's artifacts (preserved per A14(c)).
- `gemini-consult.sh` + `gemini-consults/` — preserved.
- `config.json` — set up for `shell-system ide-behaviors`; 12 non-negotiables; CHECK_ADR_BASELINE description predicts the +1 disable in 1.1 (which landed exactly as predicted — `src/commands/types.ts` introduces 1 new `eslint-disable @typescript-eslint/no-explicit-any` per ADR-0002).

**Roadmap source:** `docs/roadmap-ide-behaviors.md` (63KB; 6 sub-phases authored by Phase 0 scaffolder). A17 callouts in 1.4/1.5/1.6 sections present; 5 A18 spec-ambiguity forks left unresolved per design.

**Worktrees preserved (per skill convention, do NOT remove):**
- `.claude/worktrees/phase-1.1-use-command-registry/` (branch `phase/1.1-use-command-registry`, commit `c5e0db1`)
- `.claude/worktrees/phase-1.2-use-keybinding/` (branch `phase/1.2-use-keybinding`, commit `6d13cba`)
- `.claude/worktrees/phase-1.3-use-active-view/` (branch `phase/1.3-use-active-view`, commit `8989440`)
- 9 prior-run worktrees still preserved (Icons / e2e-harness / Disclosure runs). Not blocking.

### Library surface after 3/6 phases shipped

New exports at `src/index.ts`:
- **From 1.1**: `useCommandRegistry`, `<CommandContributor>`, `CommandDescriptor`, `CommandRegistry`, `createCommandRegistry`, `UseCommandRegistryResult`, `RegisterCommandOptions`, registry context.
- **From 1.2**: `useKeybinding`, `UseKeybindingOptions`, `parseKey`, `matchEvent`.
- **From 1.3**: `useActiveView`, `<ActiveViewProvider>`, `ActiveViewProviderProps`, `setActiveView` (imperative escape hatch).

Composition contracts emerged:
- 1.2 → 1.1: `useKeybinding` calls `useCommandRegistry().run(command)` (positional id+args; throws on unknown id; 1.2 wraps in try/catch + dev-warn).
- 1.3 → dockview: `<ActiveViewProvider dockviewApi={...}>` subscribes to `onDidActivePanelChange`, exposes `activeViewId` via context. Also accepts controlled `activeViewId` prop + imperative `setActiveView` escape hatch for non-dockview consumers.
- 1.4/1.5/1.6 (NOT YET SHIPPED) will compose with 1.3 for active-view-aware behavior (Toast scoping, Dialog focus context, Tooltip placement context).

### v3.3 first-real-run validation — outcomes captured

| Validation target | Outcome (after 3/6 phases) |
|---|---|
| A18 escape hatch (executor v3 + critic v3) | **VALIDATED** — fired 7+ times across the 3 phases (1.1 register-cleanup-vs-imperative=BOTH; 1.2 platform-detection=navigator.platform; 1.2 preventDefault-escape-via-when-false; 1.3 focus-model=dockview-event-bridge+escape-hatch; +3 minor in critics' soft observations). Critic-A + Critic-B treated all as SOFT-OBSERVATION not CONCERN per CHECK_8 A18 paragraph. **ZERO troubleshooter cycles.** |
| A17 surfacing in 1.4/1.5/1.6 sections of sub-roadmap | **VALIDATED at Phase 0 scaffold** — verbatim style-prop precedence clauses + required unit-test clauses in all 3 sections (visible in `docs/roadmap-ide-behaviors.md`). NOT YET EXERCISED at executor time (1.4-1.6 unshipped). |
| Auto-amend threshold (3 confirmed template-issue rediscoveries) | **NOT TRIGGERED** — 0 troubleshooter cycles, 0 template-issue classifications across the 3 phases. The auto-amend rule got no signal this run; A13 remains untested. |
| Stall watchdog | Fired correctly (state.json mtime > 25min during the AskUserQuestion wait between 1.1 and 1.2). |
| Verifier (NEW role, first exercise this run) | **FULL ROLE-OVERLAP confirmed 2/2** on clean FF + both critics PASS. Verifier itself recommends conditional invocation. Skipped on 1.3 as in-flight invocation. **v3.4 amendment is the headline post-run item.** |
| Doubled dispatch shape | Honored on 1.1 + 1.2 fully (probes 5/4, critics 2 parallel, verifier 1, reflection 1). 1.3 dropped verifier per recommendation. |

### Decisions captured (no user action needed)

- **DAG = strict sequential** (per user kickoff choice).
- **All 4 spec ambiguities** left to executor's A18 escape hatch (per user kickoff choice).
- **Verifier conditional** (in-flight v3.4 invocation, documented in skill-friction.md).
- **Phase numbering 1.1–1.6 fresh** for this run.
- **Sub-roadmap at `docs/roadmap-ide-behaviors.md`** as decided.

### Async tasks possibly still in flight

When this handoff was written:
- 1.3 Reflection agent `a7d0c1de39c2ecd47` was dispatched in background and may not have completed yet. Check by reading `.claude/orchestrate-roadmap/lessons.md` — if there's a `1.3` bullet line, reflection completed. If not, the fresh session may need to skip 1.3 reflection or dispatch it manually with the outcomes summary from this handoff.
- Stall watchdog `bm9kkmf0r` is persistent and will stop when the session ends or is explicitly TaskStop'd.

## Resume instructions

A fresh agent picking this up should:

1. **Read this handoff fully.**

2. **Confirm session state.** CWD = `/Users/ryanpederson/Cosmos/shell-system`. `git log -1 --oneline` should be `8989440 useActiveView + <ActiveViewProvider>`. `git status` clean (or only `.claude/orchestrate-roadmap/state.json` dirty if reflection updated it). `git rev-list --count origin/master..master` returns `5`.

3. **Verify reflection on 1.3 completed.** Check `.claude/orchestrate-roadmap/lessons.md` for a `- **1.3** (non-issue, commit 8989440): ...` line. If missing, the background reflection died — dispatch it manually with the outcomes from this handoff's "Phase 1.3" section, OR write a one-liner yourself (`Executor can ADD options beyond spec's enumerated forks when probe findings reveal them — useActiveView used dockview's onDidActivePanelChange as a 4th option beyond the spec's 3-fork list`).

4. **Verify state.json reflects 3 completed phases + 3 pending.** `python3 -c "import json; s=json.load(open('.claude/orchestrate-roadmap/state.json')); [print(p['id'], p['status']) for p in s['phases']]"` should show 1.1/1.2/1.3 completed; 1.4/1.5/1.6 pending.

5. **Begin Phase 1.4 (Toast)** via the orchestrate-roadmap skill OR by manual dispatch following the pattern this run established:
   - 5 probes (in state.json's `phases[3].probes`) in parallel: aria-live precedent, reduced-motion precedent, motion-token-prefix validation, useDisclosure-composability, A17-style-precedence-jsdoc-phrase.
   - 1 Executor (foreground, ~10-20 min).
   - 2 critics in parallel (Critic-A standard 8 checks; Critic-B A17 quality + adjacency + harness + Shape fidelity). **A17 quality is the load-bearing check here** — verify the Toaster's JSDoc on `ToasterProps['style']` names the precedence rule + cites A17, AND the unit test passes a colliding `style={{ transform: ... }}` prop and asserts consumer wins.
   - Integrator (FF merge).
   - **Verifier conditional**: SKIP if FF + both critics PASS (per in-flight v3.4); RUN if non-trivial integration.
   - Reflection (background OK).

6. **Phase 1.5 (Dialog)** after 1.4 merges. Same pattern. A18 site is `inert` attribute vs `aria-hidden` strategy. A17 site is `<Dialog>` backdrop/positioning inline styles vs consumer style.

7. **Phase 1.6 (Tooltip)** after 1.5 merges. A18 site is dismissal semantics (outside-click/blur/escape combination). A17 site is anchored-positioning inline styles vs consumer style.

8. **Drift audit** via `templates/drift-auditor.md` as the last sub-agent (read-only, 13 checks).

9. **`RUN-COMPLETE.md` overwrite** with v3.3 first-real-run validation summary. Include the verifier overlap finding (2/2 → 3/3 if 1.4/1.5/1.6 verifiers also overlap; or amended if any catches drift the critics miss).

10. **Post-run beta loop.** Read `skill-friction.md` end-to-end, propose v3.3 → v3.4 amendments via a new `skill-amendments.md`, user approves, apply. The HEADLINE amendment is conditional-verifier; check for other items captured during 1.4-1.6.

11. **Push to origin/master** ONLY after user approves the run-complete report and any v3.4 amendments. The run currently has 5 unpushed commits.

## Decisions awaiting user

1. **Verifier permanent rule**. Run has 2/2 confidence on "skip verifier for clean FF + both critics PASS". If 1.4-1.6 stay clean, that's 5/5 confidence; v3.4 amendment is high-conviction. If even one phase produces a non-trivial integration (a real rebase, a critic-fail-then-resolved cycle), the rule needs nuance. **Default: codify as v3.4 amendment after the run completes; let 1.4-1.6 finish before deciding.**

2. **Push frequency**. 5 commits unpushed. Push now (before 1.4-1.6) OR wait until the full run completes + v3.4 amendments applied? **Default: wait until run-complete + amendments**, mirror prior runs' pattern.

3. **Continue with doubled-critic dispatch on 1.4-1.6** OR drop back to 1-critic since v3.3 validation is essentially complete? **Default: continue doubled-critic.** Critic-B has caught real soft observations on every phase that Critic-A didn't surface (preventDefault unconditional adjacency on 1.2; Shape-block fidelity on 1.3); the angle-split is earning its keep even when no CONCERNs fire.

## Friction / lessons (carry-forward for 1.4-1.6 executor)

From this run so far (also in `.claude/orchestrate-roadmap/friction-notes.md`):

- **A18 multi-fork-per-phase pattern.** A18 isn't a one-shot per phase — 1.2 fired it twice, 1.3 fired it once but the JSDoc enumerated 4 alternatives (adding option 4 beyond the spec's 3). For 1.4-1.6, expect 1-3 A18 sites per phase (Toast assertion-level criteria, Dialog inert strategy, Tooltip dismissal semantics are the spec-named ones — but executor may discover more during implementation). Document each in JSDoc per probe #5 shape (spec-quote, choices considered, trade-off, location on exported hook).

- **Strict-mode double-mount precedent established (from 1.2).** 1.2 added a unit test asserting `listenerCount === 1` under `<React.StrictMode>` even though probe #4 found NO codebase precedent. This establishes the pattern. 1.3 reused it. 1.4/1.5/1.6 hooks that install global listeners (Dialog's escape-key listener; Tooltip's pointer-leave/blur listener) should add the same test.

- **Executor can ADD options beyond spec's enumerated forks when probes reveal them (from 1.3).** Spec listed 3 focus-model alternatives; executor added option 4 (dockview-event-bridge) justified by probe #1's finding of `onDidActivePanelChange`. Critic-B explicitly praised this as "one of the strongest A18 examples in the run". For 1.4-1.6, probes may reveal better paths than the spec's enumerated forks — feel free to add Option N+1 if justified, document in JSDoc.

- **preventDefault unconditional adjacency signal (from 1.2).** `useKeybinding` calls `event.preventDefault()` + `event.stopPropagation()` unconditionally on match. For 1.4-1.6 consumers registering Esc bindings (Dialog close, Tooltip dismiss), the only escape hatch to allow native browser behavior is `when: () => false`. JSDoc documents this. If 1.5 Dialog or 1.6 Tooltip wants a richer escape hatch (e.g., `preventDefault?: boolean` option on useKeybinding), that's a future amendment, NOT something to add inside their own phase.

- **Verifier skip rule (in-flight v3.4 invocation).** Skip the verifier when ALL of (clean-ff-merge, criticA-PASS, criticB-PASS, no-rebase-fallback, no-troubleshooter-cycle) hold. Documented in skill-friction.md. Phase 1.4+ executors don't need to do anything — this is an orchestrator-level decision.

- **No-Radix-etc binding (carry from AGENTS.md:20).** 1.5 Dialog focus-trap must be HAND-ROLLED. 1.6 Tooltip anchored-positioning must be HAND-ROLLED. Do NOT add `@radix-ui/*` / `@headlessui/*` / `@ariakit/*` / `react-aria` deps.

- **A17 callouts are REQUIRED in 1.4/1.5/1.6 JSDoc and tests.** The sub-roadmap's Design constraints surfaced this per A17. Each of Toast/Dialog/Tooltip:
  - Accepts consumer `style` AND manages its own inline styles.
  - JSDoc on `*Props['style']` MUST state the precedence rule (consumer wins on collision; component-managed wins for specific transition/positioning keys named in JSDoc).
  - Unit test MUST pass a colliding `style` prop and assert consumer wins.

## Status snapshot

```
origin/master:                eebd8c5 (5 commits behind master; not pushed yet)
master:                       8989440 useActiveView + <ActiveViewProvider>
3-of-6 shipped:               1.1 c5e0db1 (10f, +971); 1.2 6d13cba (9f, +850); 1.3 8989440 (11f, +918)
3-of-6 pending:               1.4 Toast; 1.5 Dialog; 1.6 Tooltip
phases pending status:        all unblocked (deps satisfied)
template versions:            executor v3, critic v3, integrator v2, reflection v2, drift_auditor v2, phase_0_scaffolder v2, troubleshooter v1, probe v1, amender v1 (per state.json snapshot)
v3.3 validation targets:      A18 escape hatch FIRED 7+ times zero-troubleshooter-cycles (VALIDATED); A17 callouts in scaffold (VALIDATED at scaffold time, NOT YET at executor); auto-amend threshold NOT TRIGGERED (no template-issue classifications); stall-watchdog FIRED CORRECTLY; verifier role OVERLAP 2/2 → v3.4 amendment headline
troubleshooter cycles:        0
critic invocations:           6 (2 per phase × 3 phases — all PASS)
new disables added:           1 total (only at src/commands/types.ts:54 for CommandRegistry registry boundary, per CHECK_ADR_BASELINE prediction; allow_increase=true)
new deps added:               0 across all 3 phases
beta_mode:                    must stay TRUE for the remaining 3 phases
in-flight v3.4 amendments:    conditional verifier (skip on clean FF + both critics PASS)
pause reason:                 context budget; mid-run orchestrator burned through more context than expected on doubled dispatch
worktree dir count:           12 (9 prior-run + 3 this-run); not blocking
gemini consults this run:     0 (no UNFIXABLE; no consults needed)
final commits to land:        3 more phases + drift audit + RUN-COMPLETE; then push origin/master if user approves
```

## Resume prompt (paste after /clear in fresh session)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md, then complete IDE-Style Behavior Primitives Phases 1.4 (Toast), 1.5 (Dialog), 1.6 (Tooltip). Start at Resume Instructions Step 1. Each phase: probes → executor → 2 critics parallel → integrator → verifier (only if non-trivial; skip per in-flight v3.4) → reflection. End with drift audit + RUN-COMPLETE.md + post-run beta loop on v3.4 amendments.
```
