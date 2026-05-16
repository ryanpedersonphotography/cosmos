**Status:** Interaction-primitives roadmap COMPLETE (9-for-9 shipped overnight, master HEAD `5e363e8`, drift audit 13/13 CLEAN). New generic orchestrator skill built at `~/.claude/skills/orchestrate-roadmap/` (v3). Next target: **Icons** future-work candidate via Phase 0 scaffold + beta-mode run + runner book. NOT YET EXECUTING — awaiting user go-ahead.
**Last updated:** 2026-05-16 (morning, post-overnight)

## Goal

`shell-system` is a UI-lib-free React component library. The original interaction-primitives roadmap (Phases 1, 2a, 2b, 3, 4, 5a–5d) shipped 9-for-9 overnight via the `/orchestrate-phases` skill — context menus + replaceDockPanel + useVersionedStorage + four story-workspace demonstrations all on master. Four future-work candidates are documented in the roadmap appendix.

**Next session's work:** kick off the **Icons** candidate as the first execution of the newly-generalized `/orchestrate-roadmap` skill, in a deliberately-beta posture so the skill gets refined for Items 2 (Disclosure) and 3 (IDE-Style) afterward.

## Where things stand

### Commits landed across sessions (atop `1c373c2` baseline)

```
5e363e8  Phase 5d: mixed-substrate workspace shapes (dockview + traditional)
476b015  Phase 5c: story switcher + per-story useVersionedStorage layouts
a7d076f  story-workspace empty-panel + replace-in-place
9f8a2f9  Phase 5b — story-workspace empty-panel + replaceDockPanel demo
c2240f9  story-workspace right-click menus
3590c97  Document future-work candidates in interaction-primitives roadmap
1ae63d3  useVersionedStorage primitive + useLocalStorageLayout refactor
d4c088a  replaceDockPanel helper
82a04b6  Default context-menu renderer
8810ccc  Panel.ContextMenu trigger seam + usePanelContextMenu hook
fdd442e  Extend orchestrate-phases skill to v2 with full 2026 agentic surface
3fcafd5  Add orchestrate-phases skill for autonomous overnight roadmap execution
27a9285  contextMenu type seam on ToolDescriptor                                   ← Phase 1 (prior session)
1c373c2  Update handoff for Phase 1 readiness                                      ← baseline
```

Master pushed: NOT yet (10 unpushed commits). User's call.

### Overnight run outcome

- 9 phases shipped to master in ~3.5 hours unattended.
- 2 Troubleshooter cycles (Phase 4 spec self-contradiction, Phase 5b token discipline) — both resolved cleanly via the harness.
- 0 Gemini consults invoked (UNFIXABLE threshold never reached).
- 0 template auto-amendments triggered.
- Drift audit 13/13 PASS.
- Full report at `.claude/phase-orchestrator/RUN-COMPLETE.md`.

### New skill built this morning at `~/.claude/skills/orchestrate-roadmap/`

Generic, project-config-driven v3 orchestrator. Folder structure:

```
~/.claude/skills/orchestrate-roadmap/
├── SKILL.md                     ← 285 lines, entry + procedure
├── templates/
│   ├── executor.md              ← Step 0 = read friction-notes (baked-in v3 lesson)
│   ├── critic.md                ← +CHECK_7 PROBE_HONORED, +CHECK_8 SPEC_CONSISTENCY, CHECK_4 var-fallback grep
│   ├── troubleshooter.md        ← Path A + Path B both first-class
│   ├── integrator.md            ← ff-only + rebase fallback
│   ├── reflection.md            ← always appends to lessons.md
│   ├── probe.md
│   ├── amender.md
│   └── drift-auditor.md
├── references/
│   ├── config-schema.md         ← project config.json schema + minimal example
│   ├── state-schema.md          ← state.json schema + resumability
│   ├── roadmap-conventions.md   ← how to author a roadmap-doc the skill can consume
│   ├── bootstrap-checklist.md   ← what user does before invoking
│   └── watchdog.md              ← stall-watchdog script
└── examples/
    ├── gemini-consult.sh        ← bundled helper for Gemini fallback
    └── shell-system/
        ├── config.json          ← actual config that ran 9-for-9
        ├── state.example.json   ← sample bootstrapped state
        └── README.md
```

**1,519 lines total. Skill registered, visible in the available-skills system reminder as `orchestrate-roadmap` (distinct from the legacy project-bound `orchestrate-phases`).**

All eight friction-note lessons from the overnight run are baked into v3 templates as defaults:

1. Friction-notes propagation = Step 0 of Executor
2. Probe-then-Critic-verify = first-class (CHECK_7)
3. Spec self-contradiction = Critic CHECK_8 + Troubleshooter Path B documented
4. Var-fallback masks undefined token = Critic CHECK_4 with namespace-parameterized grep
5. Soft spec limits = CHECK_6 escalates only at >5× without functional justification
6. Reflection always appends to lessons.md, even non-issues
7. Pre-flight commit-doc-edits-before-next-worktree = Sub-step 1.0
8. ff-only merge → rebase fallback = Integrator template

Plus four post-overnight integrations now in the main skill body: Gemini fallback, stall watchdog, drift audit, unmissable final reporting.

### Plan for next session at `/Users/ryanpederson/.claude/plans/silly-beaming-riddle.md`

Approved (via ExitPlanMode) but NOT executed. Three deliberate constraints for the next run:

1. **Phase 0 assessment** — a one-shot sub-agent scaffolds the Icons sub-phase decomposition + dedicated roadmap doc + state.json + runner book BEFORE the main loop. User reviews scaffolded artifacts.
2. **Beta mode** — sub-agents capture skill-friction (meta-feedback about the skill itself) in `.claude/orchestrate-roadmap/skill-friction.md` in addition to project friction-notes.
3. **Runner book** — `.claude/orchestrate-roadmap/runner-book.md` with checkboxes per sub-phase × sub-agent stage, plus top-level checklist of 2026 best-practice instruments (watchdog, drift audit, Gemini fallback, etc.). Updated live.

Plan file has full detail; this handoff summarizes for cold-context resume.

## Resume instructions

A fresh agent (after `/clear` or next session) should:

1. **Read this file** (you're here) for full context.
2. **Read `/Users/ryanpederson/.claude/plans/silly-beaming-riddle.md`** for the approved Icons plan (Phase 0 + beta mode + runner book design).
3. **Confirm session CWD is `/Users/ryanpederson/Cosmos/shell-system`** and master is clean at `5e363e8`.
4. **Verify the new skill is loaded:** `ls ~/.claude/skills/orchestrate-roadmap/SKILL.md && ls ~/.claude/skills/orchestrate-roadmap/templates/ ~/.claude/skills/orchestrate-roadmap/references/ ~/.claude/skills/orchestrate-roadmap/examples/`. The system-reminder skill list should include `orchestrate-roadmap`.
5. **Confirm with user before kicking off Phase 0.** This is the shakedown cruise for the new skill; user wants to be in the loop, not auto-execute.
6. **Dispatch the Phase 0 scaffolder** (one sub-agent, prompt is detailed in the plan file's Resume Instructions section step 5). Outputs: `docs/roadmap-icons-primitives.md` + `.claude/orchestrate-roadmap/{state.json, config.json, runner-book.md, skill-friction.md, friction-notes.md, lessons.md, template-history.md, gemini-consult.sh}`.
7. **Show Phase 0 outputs** to user for eyeball review.
8. **On approval, invoke `/orchestrate-roadmap`** for main loop. Beta mode active; runner book updates live; standard pipeline.
9. **After main loop exits**: drift audit, RUN-COMPLETE.md/issues.md, push notification.
10. **Post-run beta loop**: produce `skill-amendments.md` proposing concrete changes to the skill based on observed skill-friction. User approves; apply; bump skill version + template-history entries.

## Decisions awaiting user

1. **Push the 10 unpushed master commits to remote.** `git push origin master` at user's convenience. No urgency.
2. **Kick off Phase 0 for Icons, or defer?** The plan is approved; the trigger is the next invocation of either `/orchestrate-roadmap` or a "go ahead and start Phase 0" message.
3. **Choose which candidate after Icons.** Most likely **Disclosure** (it wants Icons shipped first so `<ShellRegionToggle>` can demo with real glyphs). Could also be **IDE-Style Behaviors** (largest scope; foundation for everything else). Or **MCP Server** (would accelerate authoring future primitives; pending decision a/b/c noted in the roadmap appendix).
4. **Master `dist/` is stale** — overnight run rebuilt in worktrees but never on master. Run `pnpm build` at the master CWD before next session if you want lint/typecheck to be quick.
5. **`pnpm lint` needs 8GB Node heap on this machine** (`NODE_OPTIONS=--max-old-space-size=8192`). Pre-existing on baseline; the `examples/shell-system/config.json` includes this prefix on `commands.lint_master` for the drift-audit step. Worth investigating root cause when time permits (probably a type-aware lint scope question).

## Friction / lessons

Most lessons from the overnight run live in two places:

- `/Users/ryanpederson/Cosmos/shell-system/.claude/phase-orchestrator/friction-notes.md` — 10 sections, cross-phase gotchas (jsdom-vitest `use()` avoidance, Style Dictionary alpha collapse, var-fallback grep enhancement, spec self-contradiction handling, etc.). All 8 actionable items are baked into the v3 skill templates as defaults.
- `/Users/ryanpederson/Cosmos/shell-system/.claude/phase-orchestrator/lessons.md` — 9 one-line phase lessons, chronological narrative.

Two non-drift caveats surfaced by the overnight drift audit that affect tooling, not code:

- `pnpm lint` 8GB heap requirement (above).
- Master `dist/` staleness (above).

For the upcoming Icons run, the two most likely gotchas:

- **Style Dictionary alpha collapse** — if Icons need new alpha-color tokens, register with `"type": "shadow"` in the JSON to bypass the color/css transform, OR use existing `--shell-shadow-float` precedent.
- **Var-fallback masks undefined token** — Critic CHECK_4 now catches this; if Icons want to use a new token, add it via `pnpm tokens` rather than via fallback.

Beta-mode skill-friction items being watched for during Icons (will surface in `.claude/orchestrate-roadmap/skill-friction.md`):

- Whether config schema feels awkward when project has no ADR-style invariants or tokens.
- Whether runner-book update cadence (after every stage) is right or too chatty.
- Whether Phase 0 needs its own dedicated template (currently hand-prompted in the plan).
- Whether deferred-EnterWorktree workaround is gracefully handled by the new generic templates.

## Status snapshot

```
master:                       5e363e8 (overnight run shipped 9 phases + 1 doc commit)
prior session HEAD:           1c373c2 (pre-overnight baseline)
overnight run outcome:        9-for-9 phases shipped; drift audit 13/13 CLEAN
new skill location:           ~/.claude/skills/orchestrate-roadmap/ (v3, 1519 lines across 18 files)
new skill registered:         yes — visible in available-skills as `orchestrate-roadmap`
legacy skill still on disk:   ~/Cosmos/shell-system/.claude/skills/orchestrate-phases/ (v2; keep for traceability of overnight run)
gate:                         pnpm ready (~30s; 336 tests, all green) — confirmed on master
overnight artifacts:          /Users/ryanpederson/Cosmos/shell-system/.claude/phase-orchestrator/{RUN-COMPLETE.md, drift-audit.md, friction-notes.md, lessons.md, state.json}
plan file for next session:   /Users/ryanpederson/.claude/plans/silly-beaming-riddle.md (Icons run, approved, awaiting kickoff)
ports reserved:               ide-demo 5183, story-workspace 5184, db-explorer 5185, starter-workspace 5186
canonical docs:               AGENTS.md, ARCHITECTURE.md, README.md, ROADMAP.md, docs/{TESTING,README,ADR/*,feature-map,public-api,roadmap-interaction-primitives}.md
future-work candidates:       Icons (NEXT), Disclosure, IDE-Style Behaviors, MCP Server (a/b/c pending)
next target:                  Icons via Phase 0 + beta mode + runner book
next-run shape:               ~45–90 min, user-monitored, NOT overnight
post-icons:                   review skill-amendments.md; bump skill to v3.1; pick Item 2
master pushed:                no (10 commits ahead of origin)
master dist/ fresh:           no (stale from before overnight run; rebuild before next run)
```
