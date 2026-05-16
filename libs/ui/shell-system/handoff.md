**Status:** Phase 0 Icons scaffold COMPLETE + drift-guards installed + drift audit of 9 shipped phases CLEAN. 12 working-tree changes ready to commit; nothing committed yet. Master HEAD `2b9657c`. Ready to invoke `/orchestrate-roadmap` for Icons main loop (beta mode, runner-book live updates).
**Last updated:** 2026-05-16 (afternoon, post-Phase-0)

## Goal

`shell-system` is a UI-lib-free React component library. The original interaction-primitives roadmap (9 phases) shipped 9-for-9 overnight; today's drift audit verified all 9 are clean. Next: run the **Icons** future-work candidate as the first execution of the newly-generalized `~/.claude/skills/orchestrate-roadmap/` skill (v3), in beta posture so the skill gets refined for Items 2 (Disclosure) and 3 (IDE-Style) afterward.

## Where things stand

### Today's session work (NOT yet committed — 12 working-tree changes)

```
 M AGENTS.md                                                          ← drift-guard invariant
 M docs/roadmap-interaction-primitives.md                             ← Storybook/Ladle drift patched out of Icons candidate
?? docs/roadmap-icons-primitives.md                                   ← Phase 0 scaffold output (237 lines)
?? .claude/orchestrate-roadmap/                                       ← Phase 0 artifacts dir (9 files)
   ├── config.json                                                    ← policy.beta_mode:true, roadmap_doc_path repointed
   ├── state.json                                                     ← phases 1.1, 1.3 pending; DAG 1.1→1.3
   ├── runner-book.md                                                 ← top-level instrument checklist + per-stage tables
   ├── skill-friction.md                                              ← 1 entry already: beta_mode schema gap
   ├── friction-notes.md / lessons.md / template-history.md           ← header-only, ready for sub-agents
   ├── gemini-consult.sh                                              ← executable, copied from skill examples
   └── gemini-consults/                                               ← empty dir for fallback transcripts
```

Plus two writes outside the repo:

```
~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/feedback_no_storybook_ladle_in_shell_system.md  ← new feedback memory
~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/MEMORY.md                                       ← +1 pointer line
```

### Drift findings this session

1. **Source-doc drift in Icons candidate (FIXED).** `docs/roadmap-interaction-primitives.md:662,672` referenced Storybook/Ladle entries — but shell-system has no `.storybook/`, no `.ladle/`, no `storybook|ladle` in any `package.json`. Contamination from sibling Cosmos projects (`cosmos-figma-design-system`, `my-ladle`). Patched both lines; added invariant to `AGENTS.md:21` ("Story/component-workshop hosts (no Storybook, no Ladle, no React Cosmos)"); saved feedback memory; added claim-verification clause to the Phase 0 dispatch prompt so future candidate runs catch the same class of drift.
2. **Phase 0 scaffolder dropped `IconButton` on design grounds.** `src/panel/panel-action.tsx` is already a polymorphic button+icon-slot composition with required `aria-label` and `asChild` Slot — every icon-only button across all three example apps is already a `PanelAction`. Per `AGENTS.md:9–13` (narrow primitives), shipping a second button-affordance primitive without a demonstrated second consumer is premature. Decomposition now `1.1 → 1.3` (Phase 1.2 dropped; revisit in Future-work appendix). Numbering gap intentional to preserve the candidate's mental model.
3. **Drift audit of all 9 shipped phases: CLEAN** (3 parallel Explore agents). Verified: contextMenu types locked to action/separator/submenu (no checkbox/radio/heading leak), ContextMenuCtx product-agnostic (no entityId/entityKind), Panel.ContextMenu uses single Suspense + plain useState (no useTransition), default renderer inline (no portals), token discipline 100% (color-aliases + geometry direct vars), replaceDockPanel both branches, useVersionedStorage envelope + SSR guard + all 3 failure paths fire onMigrationFailure, useLocalStorageLayout public API preserved, story-workspace async resolver real, empty-panel consumer-only (no leak into src/**), corruption-recovery e2e exists, traditional-workspace has zero `<DockSurface>` imports, tools never branch on substrate. The "9-for-9 shipped" claim verifies; Icons builds on a sound foundation.

### Skill state

`~/.claude/skills/orchestrate-roadmap/` at v3, templates v1 across the board. No amendments yet — beta-mode capture during Icons drives v3.1. Already-known fix-up items queued for post-run:

- `policy.beta_mode` not documented in `references/config-schema.md` (already logged in skill-friction.md by the scaffolder).
- No dedicated Phase 0 template — currently hand-prompted from the plan file. Today's dispatch prompt is the candidate shape; templatize if it runs cleanly.
- Claim-verification clause lives only in this run's prompt; promote to either a Phase 0 template default or `references/roadmap-conventions.md` as a "verify tool/host claims" rule.
- `skill-friction.md` format pinning (consistency across sub-agents).
- Runner-book update cadence — beta unknown, will measure.
- Pre-run drift audit of prior shipped work — pattern we used today ad-hoc; promote to a recurring "before main loop, audit referenced prior phases" sub-agent stage for derivative candidates (Disclosure, IDE-Style).

## Resume instructions

A fresh agent picking this up should:

1. **Read this file.**
2. **Read `/Users/ryanpederson/.claude/plans/gleaming-dancing-ember.md`** — today's executed dispatch plan; includes the 4-step approach (drift fix → AGENTS.md invariant → memory → scaffolder dispatch with claim-verification clause).
3. **Confirm session CWD is `/Users/ryanpederson/Cosmos/shell-system`** and `git log -1 --oneline` reads `2b9657c Reflect post-cleanup state in handoff before /clear`. Working tree should still have the 12 changes listed above.
4. **Commit the 12 working-tree changes as your first action** — gives the orchestrator a clean master for its worktree creation. Two commits if you want a clean history split, or one bundled commit. Suggested messages:
   - `docs: patch Storybook/Ladle contamination in Icons candidate + install drift guards` — covers `AGENTS.md`, `docs/roadmap-interaction-primitives.md`, the auto-memory writes.
   - `Phase 0 Icons scaffold + orchestrate-roadmap artifacts` — covers `docs/roadmap-icons-primitives.md` + `.claude/orchestrate-roadmap/`.
   - OR one bundled `Phase 0 Icons scaffold + drift-guard installation`.
5. **Optional skim** — re-read `docs/roadmap-icons-primitives.md` if you want to eyeball the spec before kickoff. The full Phase 0 review already happened pre-/clear; user signed off.
6. **Invoke `/orchestrate-roadmap`** — main loop. Beta mode active; sub-agents log to `.claude/orchestrate-roadmap/skill-friction.md`; orchestrator updates `.claude/orchestrate-roadmap/runner-book.md` after every stage transition.
7. **Monitor.** Expected wall-clock ~30–60 min (2 sub-phases). Stall watchdog armed at 25 min threshold per `config.json:35`. User wants to be in the loop, not autorun overnight.
8. **After main loop exits**: drift audit dispatches automatically (last sub-agent stage), `RUN-COMPLETE.md` or `issues.md` lands, runner book finalized, push notification fires. Do NOT push to remote unless the user asks.
9. **Post-run beta loop**: Read `.claude/orchestrate-roadmap/skill-friction.md`; produce `skill-amendments.md` proposing concrete changes to `~/.claude/skills/orchestrate-roadmap/` (likely targets are listed in "Skill state" above). User reviews + approves as a unit. Apply changes, bump skill to v3.1, add template-history entries. Then pick next candidate (Disclosure most likely — wants Icons shipped first so `<ShellRegionToggle>` can demo with real glyphs).

## Decisions awaiting user

1. **`--shell-icon-size` token policy** (raised by Phase 0 scaffolder). Phase 1.1 ships a new CSS var with `--shell-space-16` default — not a JSON entry through `tokens/*.json + pnpm tokens`. Scaffolder's recommendation: keep as CSS-var-only convention layered over `--shell-space-*` (it's a sizing knob, not a new design token). Executor / Critic can revisit. **Default: accept scaffolder recommendation.**
2. **Post-run skill-amendment policy.** Single `skill-amendments.md` doc covering all proposed v3.1 changes, you approve as a unit, I apply. **Default: this approach.**
3. **Next candidate after Icons.** Most likely **Disclosure** (wants Icons shipped first so `<ShellRegionToggle>` can demo with real glyphs). Alternates: IDE-Style Behaviors (largest scope) or MCP Server (would accelerate authoring future primitives). Pick after Icons + v3.1 amendments land.

(Resolved this session: drift fix landed, drift audit of shipped work passed, Phase 0 scaffold reviewed and approved.)

## Friction / lessons

Most lessons from the v2 overnight run live in `.claude/phase-orchestrator/{friction-notes,lessons}.md` and are already baked into v3 templates. Today's session added:

- **Sibling-project contamination is a real risk** — Cosmos workspace projects (`cosmos-figma-design-system`, `my-ladle`, `cosmos-creator`) have distinct tooling decisions. Memory + AGENTS.md invariants now guard against assuming sibling tooling exists in shell-system. Generalization: when authoring or reading any shell-system doc/plan/sub-roadmap, verify tool/host/framework references by grepping the repo before propagating.
- **Phase 0 scaffolder + claim-verification clause works** — caught the schema-gap drift (beta_mode undocumented) AND made the right design call on IconButton based on file inspection. Pattern is generalizable.
- **Pre-run drift audit of prior shipped phases is cheap and high-value** — 3 parallel Explore agents took under 5 min and verified the 9-for-9 claim. Worth doing before any derivative candidate run.

Watch-list for the Icons beta run (will surface in `skill-friction.md`):

- Does the Phase 0 dispatch prompt shape generalize cleanly to a `templates/phase-0-scaffolder.md`, or is too much of it Icons-specific?
- Does the claim-verification clause fire usefully during sub-phase work, or only at Phase 0?
- Does the runner-book stale faster than the orchestrator can update it (cadence problem)?
- Does any sub-agent surface friction that's actually a config-schema or DAG-shape gap, not a template ambiguity?
- Does the `--shell-icon-size` token-policy open question turn into a real Critic objection?

Two operational caveats carry over from the v2 run:

- `pnpm lint` needs 8GB Node heap (`NODE_OPTIONS=--max-old-space-size=8192`); carried into `.claude/orchestrate-roadmap/config.json:17` for the drift-audit step.
- Master `dist/` was rebuilt fresh midday today; should still be current at /clear time, but `pnpm build` if anything Phase 1.1 touches is uncertain.

## Status snapshot

```
master:                       2b9657c (handoff commit; pushed)
origin/master:                2b9657c (in sync)
working tree:                 12 changes ready to commit (drift-fix + Phase 0 scaffold)
prior session HEAD:           1c373c2 (pre-overnight baseline)
overnight run outcome:        9-for-9 phases shipped + drift audit 13/13 CLEAN (and re-verified today)
new skill location:           ~/.claude/skills/orchestrate-roadmap/ (v3, templates v1)
new skill registered:         yes — visible in available-skills as `orchestrate-roadmap`
target candidate:             Icons (1 of 4 future-work candidates)
Icons sub-roadmap:            docs/roadmap-icons-primitives.md (237 lines, 2 sub-phases: 1.1 primitives, 1.3 example-app migration)
Icons sub-phases:             1.1 pending → 1.3 pending (1.2 IconButton DROPPED on design grounds)
Icons run shape:              user-monitored (NOT overnight); beta mode active; runner-book live
config flags:                 policy.beta_mode:true, policy.gemini_consult_before_unfixable:true, stall_watchdog_threshold_min:25
estimated wall-clock:         ~30–60 min
gate:                         pnpm ready (~30s; 336 tests, all green) — confirmed on master pre-Phase-0
skill-friction.md preseeded:  1 entry (beta_mode schema gap)
today's plan file:            /Users/ryanpederson/.claude/plans/gleaming-dancing-ember.md (executed)
prior plan file:              /Users/ryanpederson/.claude/plans/silly-beaming-riddle.md (executed via gleaming-dancing-ember)
post-icons:                   produce skill-amendments.md → user approves → apply → bump v3.1 → pick next candidate (Disclosure recommended)
phase worktrees on disk:      none (no worktrees created yet for Icons)
phase branches on disk:       none
master dist/ fresh:           yes (rebuilt 2026-05-16 midday)
```
