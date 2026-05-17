**Status:** Disclosure / Reveal Behavior Primitives **SHIPPED** end-to-end (`useDisclosure` + `<Reveal>` + `<ShellRegionToggle>` exported in `src/index.ts`; master `744a6d9`, pushed to origin). v3.3 skill amendments **APPLIED + RECORDED** (A17 style-prop precedence convention; A18 JSDoc spec-ambiguity escape hatch). Next candidate is **IDE-Style Behavior Primitives** (parent roadmap `docs/roadmap-interaction-primitives.md:697+`). Scaffold + run via `/orchestrate-roadmap` v3.3 has NOT started; this is the handoff to a fresh agent to do `/plan` → archive → scaffold → run → drift audit → beta loop.
**Last updated:** 2026-05-17

## Goal

Run the **IDE-Style Behavior Primitives** candidate through `/orchestrate-roadmap` v3.3 as ONE run, 6 phases:
1. `useCommandRegistry` — composable directory of named commands keyed by id; ADR-0002 type-erasure at the registry boundary (mirrors `ToolRegistry` / `DockSurface` patterns).
2. `useKeybinding` — declarative `{ key, command, when }` bindings; composes with the registry.
3. `useActiveView` — focus management / active-view tracking; routes shortcuts; restores on layout change.
4. `<Toast>` — `aria-live` queueable notification surface.
5. `<Dialog>` — focus trap + restore + escape key + `aria-modal`.
6. `<Tooltip>` — anchored hover/focus-driven hint primitive.

This is the **first real exercise of v3.3** — specifically `templates/executor.md` v3 + `templates/critic.md` v3 (A18 JSDoc spec-ambiguity escape hatch) and the `references/roadmap-conventions.md` A17 subsection that Phase 0 scaffolder will surface for Toast/Dialog/Tooltip (all three accept `style` AND manage their own inline styles).

Order dependency: `useCommandRegistry` is foundational for `useKeybinding`, which is foundational for `useActiveView`. Toast/Dialog/Tooltip are independent of each other but ALL depend on the first three (the active-view notion routes shortcuts that command-palette tools eventually use; toast/dialog/tooltip don't need it directly but the run sequences them after for consistency). Scope is intentionally NOT in scope for this run: command palette itself (parent doc says it's a tool, not a primitive), MCP Server (parent doc line 755+; defer until after Phase 5d).

## Where things stand

### On-disk artifacts (already committed + pushed; `origin/master @ 744a6d9`)

**From the disclosure-primitives run (this prior session):**
- `RUN-COMPLETE.md` — final report for the Disclosure run. Reads cold; review for v3.2 amendment validation history + 3 friction-notes that carry forward.
- `docs/roadmap-disclosure.md` — completed sub-roadmap (3 phases 1.1/1.2/1.3 — all merged).
- `.claude/orchestrate-roadmap/state.json` — Disclosure run state, all 3 phases marked `completed`. WILL be archived in next session's Step 5 + replaced by Phase 0 scaffolder for IDE-Style Behaviors.
- `.claude/orchestrate-roadmap/drift-audit.md` — Disclosure run drift audit, CLEAN 13/13.
- `.claude/orchestrate-roadmap/skill-amendments.md` — **CANONICAL CHANGE RECORD for v3.3** (A17 + A18). The skill dir `~/.claude/skills/orchestrate-roadmap/` is NOT a git repo; this file is the only durable record of v3.3 edits.
- `.claude/orchestrate-roadmap/{lessons,friction-notes,skill-friction,template-history,runner-book}.md` — Disclosure run artifacts; will be archived next session before fresh artifacts emit.
- `.claude/orchestrate-roadmap/{icons-run-archive,e2e-harness-run-archive}/` — prior run archives preserved.
- `.claude/worktrees/phase-1.{1,2,3}-*` — Disclosure phase worktrees preserved; remove with `git worktree remove` when ready (not blocking).

### Commits since prior handoff was written (`d7d5ab1..744a6d9`)

9 commits, oldest → newest:

```
fd805e0 Archive e2e-harness-extraction run artifacts before Disclosure scaffold
9e855ea Phase 0 scaffold — Disclosure / Reveal Behavior Primitives
fbb97d5 useDisclosure headless hook
a334e83 Document phase 1.1 reflection (orchestrate-roadmap)
e020a2d Reveal component + mount policy
e7e5280 Document phase 1.2 reflection (orchestrate-roadmap)
0bfe39b ShellRegionToggle + starter-workspace wiring
24f0b67 Document phase 1.3 reflection (orchestrate-roadmap)
1f98837 RUN-COMPLETE — disclosure-primitives orchestrate-roadmap run final report
744a6d9 v3.3 amendments — A17 + A18 applied to orchestrate-roadmap skill
```

### Library surface AFTER Disclosure (IDE-Style Behaviors-relevant baseline)

Verified at `744a6d9`:
- `src/disclosure/{use-disclosure.ts,reveal.tsx,shell-region-toggle.tsx,types.ts,index.ts}` — NEW primitives the next run can compose against if a UI surface needs them (e.g., `<Dialog>` may internally use `useDisclosure({ open, onOpenChange })` for its show/hide state machine; `<Reveal>` could power Toast enter/leave; `<ShellRegionToggle>` is unrelated but its `aria-pressed` precedent matters for Toast dismissal semantics).
- `src/shell/` (`useShell`, `Shell`) + `src/panel/` (`Panel`, `PanelAction`, `usePanelContextMenu`) + `src/tool-catalog/` (`createToolRegistry`, `ToolHost`, `AddToolMenu`) — existing primitives the registry/keybinding/active-view phases will mirror.
- `src/persistence/use-versioned-storage.ts` — second controlled/uncontrolled reference (already known; mirrored by `useDisclosure`).
- `src/icons/` — `ChevronDown`, `ChevronRight`, `Gear`, etc. Available for Toast/Dialog/Tooltip default icons.
- `src/tokens/foundation.css` — generated from `tokens/foundation.json`. Motion tokens `--shell-dur-fast` / `--shell-dur-med` / `--shell-ease` available; Toast/Dialog enter-leave can reuse (per A17 the Phase 0 scaffolder should explicitly state style-prop precedence when authoring Toast/Dialog/Tooltip sections).
- `src/index.ts` — current public API surface. New IDE-Style Behaviors exports append here at end-of-phase per existing convention.
- `tests/e2e-app/` — the harness; new routes for IDE-Style Behaviors slot in here. Existing routes after Disclosure: `/disclosure-hook`, `/reveal-mount-policy`, `/region-toggle` plus the original e2e-harness routes.
- `examples/starter-workspace/src/App.tsx` — canonical minimal consumer; got a `<ShellRegionToggle>` button this prior session. The minimal-edit precedent applies if IDE-Style Behaviors needs a consumer demo (e.g., Toast triggered by a starter-workspace toolbar button).

### Parent roadmap source (canonical IDE-Style Behaviors scope)

`docs/roadmap-interaction-primitives.md:697+` — "Candidate: IDE-Style Behavior Primitives". 6 sub-primitives listed with Shape + ADR notes. Sequencing declared: `useCommandRegistry → useKeybinding → useActiveView → {Toast, Dialog, Tooltip}`. No stale path references (parent doc does NOT mention deleted `examples/ide-demo/`; builds fresh on layout/tool-catalog/persistence). Defer rationale on line 746 prioritizes the first 3 as high-leverage; the user has chosen to ship all 6 in one run anyway.

### Skill state after the v3.3 loop

| File | Version |
|---|---|
| `~/.claude/skills/orchestrate-roadmap/SKILL.md` | preamble still says `v3.1` (not bumped this loop; tracking via per-template markers) |
| `templates/executor.md` | **v3 (A18)** |
| `templates/critic.md` | **v3 (A18)** |
| `references/roadmap-conventions.md` | per-subsection-labeled; `v3.3 — A17 (Style-prop precedence)` added |
| `templates/integrator.md` | v2 (unchanged this loop) |
| `templates/reflection.md` | v2 (unchanged) |
| `templates/drift-auditor.md` | v2 (unchanged) |
| `templates/phase-0-scaffolder.md` | v2 (unchanged) |
| `templates/troubleshooter.md` | v1 (unchanged) |
| `templates/probe.md` | v1 (unchanged) |
| `templates/amender.md` | v1 (unchanged) |

`beta_mode` stays TRUE for the next run — v3.3 amendments have ONLY been validated by file-on-disk inspection, NOT exercised in a real run. IDE-Style Behaviors is the first real exercise.

## Resume instructions

A fresh agent picking this up should:

1. **Read this handoff fully.**

2. **Confirm session state.** CWD = `/Users/ryanpederson/Cosmos/shell-system`. `git log -1 --oneline` reads `744a6d9 v3.3 amendments — A17 + A18 applied to orchestrate-roadmap skill`. `git status` clean. `git rev-list --count origin/master..master` returns `0`.

3. **Verify v3.3 amendments landed** (4 quick checks before relying on them):
   - `head -1 ~/.claude/skills/orchestrate-roadmap/templates/executor.md` → should contain `v3` and reference A18.
   - `head -1 ~/.claude/skills/orchestrate-roadmap/templates/critic.md` → should contain `v3` and reference A18.
   - `grep "Style-prop precedence" ~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md` → 1 match.
   - `grep "JSDoc-documented ambiguity" ~/.claude/skills/orchestrate-roadmap/templates/critic.md` → 1 match.
   If any of those return zero or stale, check `.claude/orchestrate-roadmap/skill-amendments.md` (the canonical record) and re-apply the edits using the verbatim paragraphs documented there.

4. **Invoke `/plan` to scope the IDE-Style Behaviors run.** The user has pre-decided ONE run, 6 phases (see Goal section above) — `/plan` should still walk through the per-phase design decisions (focus-management semantics, ADR-0002 application at the registry boundary, Toast a11y conventions, Dialog focus-trap mechanics, Tooltip dismissal semantics). Default sequencing: 1.1 `useCommandRegistry` → 1.2 `useKeybinding` → 1.3 `useActiveView` → 1.4 Toast → 1.5 Dialog → 1.6 Tooltip. The `/plan` output should set the stage for the Phase 0 scaffolder dispatch in Step 6.

5. **Archive the Disclosure run artifacts** (mirrors the pre-Disclosure session's e2e-harness archive step). Run BEFORE Phase 0 scaffolding:
   ```bash
   mkdir -p .claude/orchestrate-roadmap/disclosure-run-archive
   mv .claude/orchestrate-roadmap/{state.json,runner-book.md,lessons.md,friction-notes.md,skill-friction.md,skill-amendments.md,drift-audit.md,template-history.md} .claude/orchestrate-roadmap/disclosure-run-archive/
   ```
   Keep in place (idempotent per A14(c)): `config.json`, `gemini-consult.sh`, `gemini-consults/`. Commit the archive move BEFORE scaffolding.

6. **Scaffold the Phase 0 sub-roadmap** using `~/.claude/skills/orchestrate-roadmap/templates/phase-0-scaffolder.md` (still v2 — was not amended in the v3.3 loop). Dispatch via Agent with the full claim-verification clause + design-grounds drop reasoning + Step 0a biome pre-flight + idempotent gemini-consult.sh handling. Emit:
   - `docs/roadmap-ide-behaviors.md` — sub-roadmap with per-phase Files-to-edit / Files-NOT-to-touch / Design constraints / Verification / Probes for 1.1–1.6. **Per A17:** Phase 0 scaffolder MUST surface style-prop precedence in the Toast / Dialog / Tooltip sections (all 3 accept `style` AND manage their own inline styles).
   - `.claude/orchestrate-roadmap/state.json` — pre-initialized with 6 phases AND `reflection: null` per phase (A14(b)). Template versions snapshot: executor v3, critic v3, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v2; troubleshooter v1, probe v1, amender v1.
   - Fresh `friction-notes.md` / `lessons.md` / `skill-friction.md` / `runner-book.md` / `template-history.md` for the new run.
   - `config.json` — update `project_name` to `"shell-system ide-behaviors"`, `roadmap_doc_path` to `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-ide-behaviors.md`. Refresh `non_negotiables_for_executor` — drop Disclosure-specific lines, add IDE-Style Behaviors-specific (ADR-0002 type-erasure at registry boundary; focus management respects dockview semantics; controlled/uncontrolled variants per existing project convention; no Radix / Headless UI / Ariakit per AGENTS.md:20; consumer-style precedence per A17 for any primitive with both `style` AND component-managed inline styles). Keep `beta_mode: true`, `gemini_consult_before_unfixable: true`, stall watchdog at 25 min.

7. **Pre-flight commit Phase 0 scaffold artifacts** (standard pattern from prior runs).

8. **Invoke `/orchestrate-roadmap`.** First real run of v3.3. Watch:
   - **A18 (executor v3 + critic v3) JSDoc-ambiguity escape hatch.** IDE-Style Behaviors WILL hit several spec-ambiguity forks — Toast `onClose` replace-vs-supplement, Dialog `onConfirm` shape, Tooltip dismissal semantics, useCommandRegistry's `register/unregister` shape vs `useEffect` return convention. Expected: Executor picks + documents in JSDoc; Critic emits SOFT-OBSERVATION; zero troubleshooter cycles. If a troubleshooter cycle fires on an ambiguity-resolution, that's a real CONCERN (contract break) — investigate.
   - **A17 (conventions style-prop precedence).** Verify the scaffolder surfaced this when authoring Toast / Dialog / Tooltip sections. If missing in `roadmap-ide-behaviors.md`, the Phase 0 scaffolder didn't read the updated conventions; capture in `skill-friction.md` as v3.3-A17 regression.
   - **Stall watchdog (25 min).** 6 phases means more chances for a stall. Toast/Dialog phases are the most likely to require a focus-trap design call mid-execution.
   - **Auto-amend threshold.** Still 3 confirmed template-issue rediscoveries. Zero this run is target. A13 (auto-amend rule-change deferred 3 times) finally gets signal if 3+ cross-phase rediscoveries fire here.

9. **Monitor.** Per-phase wall-clock similar to Disclosure: ~3-7 min Executor + ~1-2 min Critic + ~30s Integrator + ~1 min Reflection. End with drift audit + `RUN-COMPLETE.md` overwrite.

10. **Post-run beta loop.** Read `.claude/orchestrate-roadmap/skill-friction.md`, propose v3.3 → v3.4 amendments via `skill-amendments.md`, user approves, apply.

## Decisions awaiting user

The next session should surface these via `AskUserQuestion` (defaults noted). The user-decision about scope (ONE run, 6 phases) is already locked in the Goal — don't re-surface that.

1. **Phase numbering** → fresh `1.1 / 1.2 / 1.3 / 1.4 / 1.5 / 1.6` (new roadmap doc, file-scoped). **Default: fresh.**

2. **Sub-roadmap path** → `docs/roadmap-ide-behaviors.md`. **Default: as-named.**

3. **DAG declaration for Toast/Dialog/Tooltip.** They have no deps on each other per parent doc, but ALL three depend on the first 3. Options:
   - (a) Strict 1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 1.6 sequential (orchestrator runs in order; each phase blocks the next). Simplest; predictable wall-clock.
   - (b) DAG with 1.4–1.6 each blocked by `[1.1, 1.2, 1.3]` only (orchestrator MAY run 1.4–1.6 in any order or parallel if dispatch supports it). Faster wall-clock if the orchestrator parallelizes, but adds dispatch complexity.
   **Default: (a) strict sequential** — matches prior runs' pattern; v3.3 first-real-run validation prefers predictable ordering over parallelism.

4. **Command palette as a follow-up tool** → Parent doc explicitly says NOT a primitive (it's a tool built on top of the registry). After IDE-Style Behaviors ships, the next candidate question reopens. **Default: not in scope for this run; revisit after.**

5. **MCP Server sibling candidate** → Parent doc line 755+. Recommendation mild lean toward build-after-Phase-5d-ships per parent doc. **Default: not in scope for this run.**

6. **Phase 0 scaffolder template version** → still v2 (was not amended in v3.3). If during scaffolding the scaffolder uncovers a NEW friction that warrants a v3 amendment (e.g., A14(e) human summary feels stale for 6-phase candidates), capture in `skill-friction.md` for v3.4 — do NOT auto-amend mid-scaffold.

## Friction / lessons

Carry-forward from the disclosure-primitives run that applies here:

- **All 3 Disclosure friction-notes apply.** Found in `.claude/orchestrate-roadmap/disclosure-run-archive/friction-notes.md` after Step 5 archive. Specifically:
  - **Prop-bundler handler arity** — applicable to `useKeybinding` (handler bundlers for `onKeyDown` / `onKeyUp` should match handler arity in their public typing).
  - **Consumer `style` wins precedence** — applicable to Toast / Dialog / Tooltip (all three accept `style` AND manage inline styles). A17 is the convention; the Phase 0 scaffolder MUST surface it in each of those phase sections.
  - **JSDoc spec-ambiguity escape hatch** — applicable to ALL 6 phases. v3.3 executor + critic are briefed to handle this without troubleshooter escalation.

- **v3.3 first-real-run signals to watch:**
  - Zero troubleshooter cycles is the target.
  - If executor v3's JSDoc escape hatch fires (i.e., a phase encounters spec ambiguity), capture in `skill-friction.md` as POSITIVE confirmation (not friction) per A18's intent.
  - If executor v3 still freezes on ambiguity (asks the user, escalates to spec-amendment), THAT'S the v3.3 friction-note — the amendment didn't take. Investigate.

- **Skill version reminder.** `~/.claude/skills/orchestrate-roadmap/` is NOT a git repo. `.claude/orchestrate-roadmap/skill-amendments.md` (or its archived copy under `disclosure-run-archive/`) is the canonical change record. If v3.3 amendments mysteriously regress mid-run (file edits got rolled back by some external tool), check that file first to re-apply.

- **Library is consumer-stable except where IDE-Style Behaviors EXPANDS it.** This run ADDS 6 primitives. Existing surface (Shell, Panel, DockSurface, ToolRegistry, persistence, Disclosure) is NOT to be modified. New primitives land in NEW directories under `src/` (likely `src/commands/`, `src/keybindings/`, `src/focus/`, `src/toast/`, `src/dialog/`, `src/tooltip/` — Phase 0 scaffolder decides exact dir names).

- **Worktrees from prior runs preserved.** `git worktree list` will show 9 entries (3 Icons + 3 e2e-harness + 3 Disclosure). Remove the older ones with `git worktree remove` if cleanup is desired before this run; not blocking.

- **Token discipline still binding.** If a phase needs NEW motion / sizing tokens, they go in hand-authored `tokens/foundation.json` source → `pnpm run tokens` regenerates `src/tokens/foundation.css`. Per A17 convention, ALL new motion-token references should be DOCUMENTED in the consuming phase's spec with style-prop precedence stated explicitly.

- **No story-host (AGENTS.md:21).** Visual verification stays via `tests/e2e-app/` Playwright routes + jsdom-friendly vitest. NEVER `getComputedStyle` for `var()` in jsdom.

## Status snapshot

```
origin/master:                744a6d9 (in sync with master; pushed end of v3.3-amendments commit)
master:                       744a6d9 (clean working tree)
last completed run:           disclosure-primitives (Phase 1.1 + 1.2 + 1.3 + v3.3 beta loop A17+A18). See RUN-COMPLETE.md.
last completed run status:    SHIPPED + PUSHED. drift-audit CLEAN 13/13.
next candidate:               IDE-Style Behavior Primitives
new roadmap doc to author:    docs/roadmap-ide-behaviors.md (does NOT exist yet)
parent roadmap source:        docs/roadmap-interaction-primitives.md:697+ (IDE-Style Behaviors section)
target surfaces:              src/commands/ (useCommandRegistry); src/keybindings/ (useKeybinding); src/focus/ (useActiveView); src/toast/; src/dialog/; src/tooltip/ (final dir names: Phase 0 scaffolder's call)
harness route additions:      tests/e2e-app/src/routes/{command-registry,keybinding,active-view,toast,dialog,tooltip}.tsx (6 new routes; route-registry update)
demo wiring locations:        TBD per Phase 0 scaffolder; precedent is examples/starter-workspace/src/App.tsx (minimal, one feature added per run)
phases expected:              6 (1.1 useCommandRegistry, 1.2 useKeybinding, 1.3 useActiveView, 1.4 Toast, 1.5 Dialog, 1.6 Tooltip)
phases LOC estimate:          ~100-300 src-LOC per phase + ~50-150 test-LOC per phase (Toast/Dialog likely larger due to focus trap + a11y wiring)
skill version:                templates v3 (executor, critic — A18); v2 (integrator, reflection, drift-auditor, phase-0-scaffolder); v1 (troubleshooter, probe, amender). references/roadmap-conventions.md has v3.3-A17 subsection. SKILL.md preamble says v3.1 (not bumped).
skill in git:                 NO (~/.claude/skills/ is not a repo); .claude/orchestrate-roadmap/skill-amendments.md is the canonical change record (and after Step 5 archive: disclosure-run-archive/skill-amendments.md)
beta_mode:                    must stay TRUE for this run (validates v3.3 amendments in their first real exercise)
v3.3 amendments to validate:  A17 (style-prop precedence in conventions) — verify Phase 0 scaffolder surfaces in Toast/Dialog/Tooltip sections; A18 (executor + critic JSDoc spec-ambiguity escape hatch) — verify zero troubleshooter cycles on ambiguity-resolution choices
deferred candidates:          Command palette tool (parent doc says NOT a primitive); MCP Server (parent doc line 755+, recommendation: build after Phase 5d)
artifacts-dir archiving:      Step 5 of Resume Instructions — move disclosure-run artifacts to .claude/orchestrate-roadmap/disclosure-run-archive/ BEFORE scaffolding
pre-run drift fix:            none needed; master is green + pushed
operational caveats:          NODE_OPTIONS=--max-old-space-size=8192 for pnpm lint (already in config.json); biome ignores .claude/orchestrate-roadmap/** AND .claude/worktrees/** (R2 from prior session)
phase branches preserved:     phase/1.1-icon-primitives, phase/1.3-icons-migration (Icons run); phase/1.1-harness-scaffold, phase/1.2-migrate-specs, phase/1.3-delete-demos (e2e-harness run); phase/1.1-use-disclosure, phase/1.2-reveal-mount-policy, phase/1.3-shell-region-toggle (Disclosure run)
phase worktrees preserved:    .claude/worktrees/{phase-1.1-icon-primitives, phase-1.3-icons-migration, phase-1.1-harness-scaffold, phase-1.2-migrate-specs, phase-1.3-delete-demos, phase-1.1-use-disclosure, phase-1.2-reveal-mount-policy, phase-1.3-shell-region-toggle}
session ahead of origin:      0 (clean; ready for /clear)
```
