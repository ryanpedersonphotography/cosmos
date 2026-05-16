**Status:** Phase 1 of the interaction-primitives roadmap is shipped on master (`27a9285`). An autonomous overnight orchestrator skill (`/orchestrate-phases`) is built, committed (`fdd442e`), smoke-tested, and ready to execute the remaining 8 phases serially with full 2026 agentic guardrails (Probe / Executor / Critic / Troubleshooter / Integrator / Reflection + Template-Amender). One invocation away from full execution.
**Last updated:** 2026-05-16

## Goal

`shell-system` is a UI-lib-free React component library at `baseline-v0.1.0`. The **interaction-primitives roadmap** stages 9 deliverables (Phases 1, 2a, 2b, 3, 4, 5a–5d) that add tool-aware right-click menus, in-place panel reconfiguration, versioned persistence, and end-to-end demonstrations. Phase 1 (a type-only seam on `ToolDescriptor`) is merged. The remaining 8 phases run autonomously tonight via the orchestrator skill — no human in the loop until morning.

## Where things stand

### Commits landed this session (atop `1c373c2` baseline)

```
fdd442e  Extend orchestrate-phases skill to v2 with full 2026 agentic surface
3fcafd5  Add orchestrate-phases skill for autonomous overnight roadmap execution
27a9285  contextMenu type seam on ToolDescriptor                                   ← Phase 1
1c373c2  Update handoff for Phase 1 readiness                                      ← session entry point
```

Master pushed: NOT yet. User's call; no urgency.

### Orchestrator harness (v2) — on disk now

**Tracked (committed):**
- `/Users/ryanpederson/Cosmos/shell-system/.claude/skills/orchestrate-phases/SKILL.md` — full orchestrator procedure + 7 sub-agent dispatch templates (Executor, Critic, Troubleshooter, Integrator, Reflection, Probe, Template-Amender) + version markers per template. v2 schema.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/.gitignore` — keeps `worktrees/` and `phase-orchestrator/` (excluding the skill dir) untracked.

**Gitignored runtime state (lives at `.claude/phase-orchestrator/`):**
- `state.json` — schema v2; tracks per-phase status, template versions, failure patterns, optional probes. Phase 1 = `completed`, others = `pending`. Phase 3 ships with a `dockview-api-check` probe.
- `friction-notes.md` — cross-phase observations sub-agents append while running. Seeded with the "pnpm build before pnpm ready" gotcha.
- `lessons.md` — one-liner per phase from the Reflection agent. Seeded with Phase 1's non-issue entry.
- `template-history.md` — every template version + auto-amendment with diff. Seeded with the v1 baseline record.
- `morning-report.md` — written at the end of orchestration (sections: shipped / needs_attention / blocked / friction patterns / harness-v3 suggestions).
- `memory-suggestions.md` — written at the end of orchestration (proposed memory entries to curate).

### Roadmap + Phase 1 deliverable on disk

- `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md` — canonical 9-phase spec. Each phase has files-to-edit / files-NOT-to-touch / design constraints / verification. Orchestrator agents read the relevant §Phase N section as their contract.
- Phase 1 shipped (commit `27a9285`): `ContextMenuCtx` + `ContextMenuItem` types + `contextMenu?` field on `ToolDescriptor` + `DockTool` JSDoc clarification + 6 type-tests + ARCHITECTURE.md + expectedExports extension + auto-regen docs.
- Phase 1 worktree (`.claude/worktrees/phase-1-context-menu-types/`) and branch (`phase/1-context-menu-types`) preserved for traceability.

### Worktrees + branches state

- `master` is at `fdd442e` (clean working tree).
- `phase/1-context-menu-types` branch + worktree preserved (already merged via fast-forward).
- No other phase worktrees exist yet — the orchestrator creates them on demand.

## Resume instructions

A fresh agent picking this up tonight should:

1. **Verify the orchestrator is loaded.** The skill is registered via `.claude/skills/orchestrate-phases/SKILL.md`; the slash command `/orchestrate-phases` should appear in the available-skills list. If not, the file is at the path above — re-launch Claude Code to refresh the skill registry.
2. **Confirm session CWD is master** (`/Users/ryanpederson/Cosmos/shell-system/`). If you're inside a phase worktree, `ExitWorktree(keep)` first.
3. **Sanity-check state**: `cat .claude/phase-orchestrator/state.json | jq '.phases | to_entries | map({phase: .key, status: .value.status})'` should show Phase 1 = `completed`, others = `pending`. If anything else, the orchestrator will refuse to start.
4. **Invoke**: `/orchestrate-phases`. The orchestrator reads state.json, picks Phase 2a (first pending with all deps completed), dispatches sub-agents in order (Probe? → Executor → Critic → Troubleshooter? → Integrator → Reflection), updates state after each, repeats. The session stays alive while sub-agents run.
5. **Walk away.** Don't intervene. The orchestrator handles failures via Troubleshooter (3-attempt budget); unfixable failures mark the phase `needs_attention` and continue with non-dependent phases.

### Morning verification

Read in this order:

1. `git -C /Users/ryanpederson/Cosmos/shell-system log master --oneline -15` — what shipped (each completed phase = 1 merge commit).
2. `.claude/phase-orchestrator/morning-report.md` — orchestrator's consolidated summary.
3. `.claude/phase-orchestrator/template-history.md` — any auto-amendments the orchestrator made to its own templates overnight (each entry has a full unified diff for audit).
4. `.claude/phase-orchestrator/lessons.md` — chronological one-liner per phase.
5. `.claude/phase-orchestrator/friction-notes.md` — what surprised agents along the way.
6. `.claude/phase-orchestrator/memory-suggestions.md` — proposed user-memory entries to curate.
7. `cat .claude/phase-orchestrator/state.json | jq '.phases'` — phase-by-phase status detail.

## Decisions awaiting user

None active for tonight's run. The harness is built, smoke-tested, and the policy decisions (auto-merge on green, troubleshoot-then-skip, Tier-3 features enabled, auto-amend after 3 template-issue failures) are locked into `state.json`'s `policy` field.

Tomorrow (post-overnight) you'll have these decision points:

1. **Push to remote**: master accumulated up to 8 more commits overnight. `git push origin master` at your convenience.
2. **Promote selected friction-notes / lessons** into tracked documentation (e.g., `docs/` or `AGENTS.md` or auto-memory). The orchestrator writes `memory-suggestions.md` to help with this.
3. **Review any auto-amendments** in `template-history.md`. Revert via `git show <pre-amend-sha>:.claude/skills/orchestrate-phases/SKILL.md > .claude/skills/orchestrate-phases/SKILL.md` if any are unwanted.
4. **Review `needs_attention` phases** (if any) — their branches are preserved; the troubleshooter's last attempt is the latest commit on the branch. Either finish manually or instruct a fresh `/plan` session.

## Friction / lessons

- **`pnpm build` is required BEFORE `pnpm ready` in fresh worktrees.** Worktrees don't share `node_modules` / `dist/`. The `pnpm ready` chain runs lint before build; without prior `dist/*.d.ts`, example apps' type-aware lint reports "unresolved" warnings on `examples/**`. The Executor template's Step 6 has this inline; the orchestrator template version starts at v1 with this guard already in place.
- **The `expectedExports` array in `tests/architecture-invariants.test.ts` was value-only by precedent before Phase 1.** Phase 1's roadmap directive explicitly extended it with types, paired with an `ARCHITECTURE.md` §2 mention so the cross-check passes mechanically. Future phases that add new types may follow the same pattern; future phases that add new components/hooks/factories MUST extend this array.
- **`useTransition` is the wrong tool for awaiting Promises** (Phase 2a). Use plain `useState` pending state + `aria-busy`. ONE Suspense boundary around the async menu-item resolver, nothing else.
- **Portals lose the Shell root's class cascade** (Phase 2b). Default to inline rendering inside the `<Panel>` subtree. Only consider portaling if z-index/clipping issues actually appear, and if so add a `<Shell.PortalRoot>` primitive rather than copying classes by hand.
- **Token discipline is the easiest thing to slip on.** `-color` aliases for color, direct vars for geometry, never hand-edit `src/tokens/**`. New tokens go in `tokens/<axis>/<file>.json` and regenerate via `pnpm tokens`. The Critic checks this on every phase.
- **ADR-0002 type-erasure boundary**: `<any>` at `ToolCatalog.tools` / `ToolRegistry.tools` / `DockSurface.tools` is load-bearing; the `eslint-disable` comments are deliberate. The Critic's CHECK_5 enforces baseline disable counts.

For the running log: `.claude/phase-orchestrator/friction-notes.md` (the Critic + Troubleshooter + Reflection agents append there).

## Status snapshot

```
master:                  fdd442e
prior-session HEAD:      1c373c2
shipped this session:    Phase 1 (commit 27a9285) + orchestrator v1 (3fcafd5) + orchestrator v2 (fdd442e)
working tree:            clean (tracked files); gitignored artifacts exist under .claude/phase-orchestrator/
gate:                    pnpm ready (~30s + e2e; 291 tests, 32 e2e, zero lint warnings) — confirmed green for Phase 1
master pushed:           no (local-clean; user's call)
worktrees active:        phase-1-context-menu-types/ (kept; already merged)
worktrees pending:       8 (one per remaining phase; orchestrator creates on demand)
tag:                     baseline-v0.1.0 (still valid as the library-API rollback point)
ports reserved:          ide-demo 5183, story-workspace 5184, db-explorer 5185, starter-workspace 5186
canonical docs:          AGENTS.md, ARCHITECTURE.md, README.md, ROADMAP.md, docs/{TESTING,README,ADR/*,feature-map,public-api,roadmap-interaction-primitives}.md
orchestrator skill:      .claude/skills/orchestrate-phases/SKILL.md (v2 schema)
orchestrator state:      .claude/phase-orchestrator/state.json (schema v2)
phases completed:        1
phases remaining:        2a, 2b, 3, 4, 5a, 5b, 5c, 5d (8 total)
serial order tonight:    2a → 2b → 3 → 4 → 5a → 5b → 5c → 5d
auto-merge policy:       on (pnpm ready green → Integrator commits + ff-merges to master)
auto-amend policy:       on (after 3 same-pattern template-issue failures, validated additive-only)
recursive decomposition: opt-in by Executor for large phases (max 1 level)
invocation:              /orchestrate-phases (from a fresh session at master CWD)
```
