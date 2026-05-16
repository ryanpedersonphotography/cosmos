**Status:** Interaction-primitives roadmap landed; ready to start Phase 1 (`contextMenu` type seam on `ToolDescriptor`) in a fresh `/plan` session. Master at `aeb1b43`. Working tree clean. `pnpm ready` green: typecheck + biome + lint (zero warnings) + tests + tsup build + examples typecheck + 27 ide-demo e2e + 5 starter-workspace e2e all passing.
**Last updated:** 2026-05-16

## Goal

`shell-system` is a UI-lib-free React component library at `baseline-v0.1.0`. Six primitives, three appearance axes (Theme × Mode × Style), four example apps. The library has agent-native operating docs (`AGENTS.md` canonical, `CLAUDE.md` pointer), three ADRs protecting load-bearing decisions, and an architecture-invariants test that enforces directory boundaries, dockview containment, and generated-doc freshness as executable rules. The new **interaction-primitives roadmap** stages six phases of context-menu, panel-replace, and versioned-persistence primitives — each phase is shipped on its own `phase/<n>-<short>` worktree+branch, behind a `pnpm ready` green gate, with merge only after user review.

## Where things stand

### Commits landed this session (atop `8a3b1cf`)

```
aeb1b43  Add interaction-primitives roadmap with per-phase /plan prompts
c2435a6  Fix NotesTool textarea to follow theme tokens
687dace  docs: tighten composeRegistries description in README
15ae3a1  Tool-catalog: single-source-of-truth refactor
8a3b1cf  Extend dockview containment: examples may import structural CSS only   ← prior session HEAD
```

Master pushed: NOT yet. Working tree is clean locally; `git push origin master` is the user's call.

### Key on-disk artifacts (current state)

- `/Users/ryanpederson/Cosmos/shell-system/ROADMAP.md` — short forward-looking bullets (token-axis, color-tokens, npm-publish) PLUS a new "Multi-phase initiatives" section pointing to the depth doc below.
- `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md` — six-phase roadmap with per-phase `/plan` prompts. Phase 1 → 2a → 2b → 3 → 4 → 5(a-d). Each phase's prompt block can be copy-pasted into a fresh `/plan` session. Token-discipline pass already applied.
- `/Users/ryanpederson/Cosmos/shell-system/src/tool-catalog/build-registry.ts` (new) — accessor surface helper shared by both factories.
- `/Users/ryanpederson/Cosmos/shell-system/src/tool-catalog/merge-descriptor.ts` (new) — pure descriptor-merge primitive with optional `onConfigCollision` callback.
- `/Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/tools/NotesTool.{tsx,css}` — token-compliant textarea styling matching the `add-tool-menu.css` precedent.

### Agent memory updates

Three new memories under `~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/`:
- `feedback_cosmos_vision_is_motivating_not_in_scope.md` — cosmos-creator references describe consumer experience to *enable*, never in-scope work.
- `feedback_multi_phase_plans_become_roadmap_files.md` — multi-phase plans → roadmap doc with copy-paste `/plan` prompts, never auto-execute.
- `feedback_branch_worktree_per_phase_green_gate.md` — phase work on `phase/<n>-<short-name>` worktree+branch; merge only after green gate + user review.

### Workflow gates that now apply to every phase

Per `feedback_branch_worktree_per_phase_green_gate.md`:
- Each phase runs in `.claude/worktrees/<phase-name>/` on a `phase/<n>-<short-name>` branch.
- Worktree needs `pnpm install` after creation (worktrees don't share node_modules with master).
- `pnpm ready` is the merge gate (AGENTS.md:24). For docs-only phases, gate reduces to "user reviews the diff."
- Merge to master happens via cherry-pick (preferred for clean linear history) or no-ff merge.

## Resume instructions

A fresh agent picking this up should:

1. Read this file, then `AGENTS.md` (canonical agent rules), then `docs/roadmap-interaction-primitives.md` (the depth doc).
2. To begin Phase 1, paste the block from `docs/roadmap-interaction-primitives.md` §"`/plan prompt for Phase 1`" (lines 105-135 of that file) into Claude Code's `/plan` mode. That kicks off a fresh planning session for Phase 1 with all context inlined.
3. Phase 1 deliverable: `contextMenu` field on `ToolDescriptor` (TYPE ONLY, no UI yet) + `DockTool` JSDoc one-line clarification. Worktree+branch: `phase/1-context-menu-types`. Verification: `pnpm ready` green; no behavior change in any example.
4. After Phase 1 ships, return to the roadmap and copy the Phase 2a prompt — phases are independent units.

## Decisions awaiting user

None active. The roadmap is approved, the Phase 1 prompt is locked in, the worktree workflow is documented.

Optional future decision (not blocking Phase 1):
- Whether to `git push origin master` the four commits landed this session. Recommendation: push when convenient — no urgency, master is local-clean.

## Friction / lessons

- **Git worktrees don't share `node_modules` or `dist/`**. After `EnterWorktree`, run `pnpm install` AND `pnpm build` before `pnpm ready` — otherwise lint fails with "type could not be resolved" against `shell-system` imports because consumer typecheck sees the package's exports as unresolved. Phase 1 prompt already calls out the `pnpm install` step; the `pnpm ready` chain itself handles `pnpm build` once deps are present.
- **`ExitWorktree action: "remove"` refuses to remove a worktree with unmerged commits** on its branch. For the branch-per-phase workflow: commit on the branch → `ExitWorktree keep` → cherry-pick the commit onto master → `git worktree remove` + `git branch -D` manually. This is the cleanest path for 1-commit branches; gives linear history.
- **Token discipline is the easiest thing to slip on.** The roadmap §Design Principles #11 documents the rules (`-color` aliases for color, direct vars for geometry, never hand-edit `src/tokens/**`, new tokens go in `tokens/<axis>/<file>.json`). Phase 2b's prompt is the most token-sensitive — it ships a CSS file — and has explicit examples copied from `src/tool-catalog/add-tool-menu.css`.
- **`useTransition` is the wrong tool for awaiting Promises.** Phase 2a's async menu actions use plain `useState` pending state + `aria-busy`. Suspense (one boundary) handles async menu-item resolution.
- **Portals lose the Shell's class cascade.** Default to inline rendering for `<Panel.ContextMenu>` chrome (Phase 2b); only consider portaling if z-index/clipping issues actually appear — and if so, add a `<Shell.PortalRoot>` primitive rather than copying classes by hand.

## Status snapshot

```
master:                  aeb1b43
prior-session HEAD:      8a3b1cf
new commits:             4 (dedup refactor, docs alignment, NotesTool fix, roadmap)
working tree:            clean
gate:                    pnpm ready (~30s + e2e; 282+ tests, 32 e2e, zero lint warnings)
master pushed:           no (local-clean; user's call)
worktrees:               none active (both removed after merge)
tag:                     baseline-v0.1.0 (still valid as the library-API rollback point)
ports reserved:          ide-demo 5183, story-workspace 5184, db-explorer 5185, starter-workspace 5186
canonical docs:          AGENTS.md, ARCHITECTURE.md, README.md, ROADMAP.md, docs/{TESTING,README,ADR/*,feature-map,public-api,roadmap-interaction-primitives}.md
phase-1 prompt location: docs/roadmap-interaction-primitives.md, section "/plan prompt for Phase 1"
phase-1 branch:          phase/1-context-menu-types (not yet created)
phase-1 worktree:        .claude/worktrees/phase-1-context-menu-types/ (not yet created)
```
