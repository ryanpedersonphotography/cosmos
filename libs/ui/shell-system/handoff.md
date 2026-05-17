**Status:** Next candidate is **Disclosure / Reveal Behavior Primitives** (the disclosure section of the interaction-primitives roadmap — `docs/roadmap-interaction-primitives.md:675-695`). Scaffold + run via `/orchestrate-roadmap` v3.2 has NOT started; this is the handoff to a fresh agent to do that scaffolding and kick off the run. **e2e-harness-extraction run is complete and pushed** — see `RUN-COMPLETE.md` — and is **deferred from active scope**, not stale. v3.2 skill amendments are applied + pushed (commit `9b48e8e`).
**Last updated:** 2026-05-17

## Goal

Run the **Disclosure** candidate through `/orchestrate-roadmap` v3.2:
1. **Phase 0 scaffold** (first run of `templates/phase-0-scaffolder.md` v2 — the just-amended template). Author `docs/roadmap-disclosure.md` derived from the parent roadmap's "Candidate: Disclosure / Reveal Behavior Primitives" section.
2. **Execute** the per-phase pipeline against `docs/roadmap-disclosure.md`. Likely 2–3 phases:
   - `useDisclosure({ id, initial, onChange })` headless hook + tests
   - `<ShellRegionToggle region label icon>` (or `useShellRegionToggle(region)`) — declarative binding for the most common case; depends on Icons primitives (shipped in the prior Icons run) and useDisclosure
   - `<Reveal mountPolicy="lazy"|"always"|"unmount">` + motion tokens (`--shell-duration-fast`, `--shell-easing-standard`)
3. **Surface decisions** before scaffolding: the parent roadmap's "App.tsx:202 file picker" defer-rationale reference is STALE (demos were deleted in the e2e-harness run). The "where will this be demonstrated?" question reopens — see Decisions below.
4. **Validate v3.2 skill amendments in their first real run** — specifically `templates/phase-0-scaffolder.md` v2 (A14 bundle, NEW Step 0a biome.json check + composite candidate scope language + idempotent gemini-consult.sh handling + per-rule "skip if N/A" + Step 10 human summary + pre-init `reflection: null`), plus A15 (deletion-phase rule — N/A for Disclosure but documented), A16 (state.json `reflection` field documented + pre-initialized at scaffold time).

Scope is intentionally narrow. Not in scope: IDE-Style Behaviors (the larger sibling roadmap section at `roadmap-interaction-primitives.md:697+`), MCP Server. Both pause until Disclosure lands.

## Where things stand

### On-disk artifacts (already committed + pushed; origin/master @ `9b48e8e`)

**From the e2e-harness-extraction run (this session):**
- `RUN-COMPLETE.md` — final report for the e2e-harness run. Read for context on v3.1 amendment validation (A3/A10/A12/A7), the harness layout (`tests/e2e-app/` + 9 routes hosting 12 specs), and the post-run drift caveats.
- `docs/roadmap-e2e-harness.md` — completed roadmap doc (3 phases 1.1/1.2/1.3).
- `.claude/orchestrate-roadmap/e2e-extraction-audit.md` — the spec-by-spec triage that drove Phase 0.
- `.claude/orchestrate-roadmap/skill-amendments.md` — v3.2 amendment record (A14/A15/A16/R2 APPLIED, A13 DEFERRED).
- `.claude/orchestrate-roadmap/template-history.md` — per-amendment records.
- `.claude/orchestrate-roadmap/skill-friction.md` — 8 observations from this run, all addressed or deferred.
- `.claude/orchestrate-roadmap/drift-audit.md` — final 13-check audit (12 PASS + 1 DRIFT remediated post-run at `0b00bcd`).
- `docs/demo-issues-for-rebuild.md` — punch-list captured before demo deletion.
- `~/.claude/skills/orchestrate-roadmap/` — v3.2 skill source. `templates/phase-0-scaffolder.md` is now v2; `references/roadmap-conventions.md` has the deletion-phase rule appended; `references/state-schema.md` documents `phases.<id>.reflection`. Skill dir is NOT a git repo; `template-history.md` in shell-system is the canonical change record.

**From the prior Icons run (still relevant as historical reference):**
- `.claude/orchestrate-roadmap/icons-run-archive/` — full archived state of the Icons run (state.json, friction-notes, lessons, runner-book, skill-friction, skill-amendments, template-history, drift-audit).

### The Disclosure candidate scope (parent doc context)

Source: `docs/roadmap-interaction-primitives.md:675-695` — "Candidate: Disclosure / Reveal Behavior Primitives".

**Three sub-gaps identified by the parent roadmap:**
1. **Declarative trigger binding** — today's consumers rebuild the `<PanelAction onClick={() => toggle('right')} aria-pressed={!collapsed.right} ...>` glue. Candidate: `<ShellRegionToggle region label icon>` or `useShellRegionToggle('right')`.
2. **Ad-hoc disclosure** (outside Shell regions) — today's consumers reinvent `useState(false)` + trigger/anchor/keyboard wiring. Candidate: `useDisclosure({ id, initial, onChange })` returning `{ open, show, hide, toggle, getTriggerProps, getContentProps }`. Possibly paired with `<Reveal>`.
3. **Mount/visibility policy + transitions** — today is instant `display: none` or unmount/remount. Candidate: `<Reveal mountPolicy="lazy"|"always"|"unmount">` honoring motion tokens.

**Constraints** (per parent doc + project AGENTS.md):
- No new UI-lib deps (AGENTS.md:20). Stays headless: state + a11y conventions only; CSS lives in shell-system token vars.
- No Radix / Headless UI / Ariakit / React Aria adoption.
- React 19 patterns: one Suspense per async boundary, plain useState, no `use(promise)` (jsdom-vitest hostile).

**Order dependency satisfied:** parent doc said "Icons → Disclosure since `ShellRegionToggle` wants real icons to demo cleanly." Icons shipped in the Icons run; src/icons/ exists and is wired into the existing primitives. Disclosure is unblocked.

### Library surface today (Disclosure-relevant baseline)

Verified at `9b48e8e`:
- `src/shell/shell.tsx` already exports `useShell()` returning `{ sizes, collapsed, setSize, setCollapsed, toggle }` — this is the controlled/uncontrolled reference pattern Disclosure should mirror.
- `src/persistence/use-versioned-storage.ts` is the second controlled/uncontrolled reference (read its options shape for `useDisclosure`'s API echo).
- `src/icons/` — shipped Icons primitives; available for `ShellRegionToggle`'s default trigger glyph.
- `src/tokens/foundation.css` — where motion tokens (`--shell-duration-fast`, `--shell-easing-standard`) would land (verify by reading the file before adding; may need a new `motion.css` or it may slot into foundation).
- `src/index.ts` — current public API; Disclosure primitives would be added here at the end of their Phase.
- `tests/e2e-app/` — the harness from the just-completed run; new routes for Disclosure scenarios slot in here (`/disclosure-hook`, `/region-toggle`, `/reveal-mount-policy` etc.). Harness LOC is currently ~1538 src-LOC; Disclosure work should stay incremental (likely under 300 LOC of additions).

## Resume instructions

A fresh agent picking this up should:

1. **Read this handoff.**

2. **Skim `RUN-COMPLETE.md`** for v3.1 amendment validation results + harness layout. Skim `docs/roadmap-interaction-primitives.md:675-695` for the canonical Disclosure scope. Skim `.claude/orchestrate-roadmap/skill-amendments.md` for what v3.2 changed (especially `phase-0-scaffolder.md` v2's new Step 0a).

3. **Confirm session CWD is `/Users/ryanpederson/Cosmos/shell-system`** and `git log -1 --oneline` reads `9b48e8e orchestrate-roadmap v3.1 → v3.2 beta loop`. `git status` should be clean. `git rev-list --count origin/master..master` should be 0.

4. **Verify the v3.2 amendments landed** (sanity check before relying on them):
   - `head -1 ~/.claude/skills/orchestrate-roadmap/templates/phase-0-scaffolder.md` → should show `v2` in the marker comment.
   - `grep "Deletion-phase artifacts" ~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md` → should match.
   - `grep "phases.<id>.reflection" ~/.claude/skills/orchestrate-roadmap/references/state-schema.md` → should match.
   - `grep "\.claude/worktrees" /Users/ryanpederson/Cosmos/shell-system/biome.json` → should match (R2 landed).

5. **Audit the Disclosure candidate scope.** Per the parent roadmap's three sub-gaps, decide:
   - **One run or split?** Ship all three primitives in one orchestrate-roadmap run (3 phases) OR ship `useDisclosure` first (1 phase) then `<ShellRegionToggle>` + `<Reveal>` separately (next run). The parent doc treats them as one candidate, so default = ONE RUN with 3 phases.
   - **Phase sequencing:** likely `1.1 useDisclosure` → `1.2 <Reveal> + motion tokens` → `1.3 <ShellRegionToggle>`. `ShellRegionToggle` composes the other two so it goes last.
   - **Harness route layout:** propose 3 new routes under `tests/e2e-app/src/routes/`: `/disclosure-hook`, `/reveal-mount-policy`, `/region-toggle`. The composition smoke at `/` doesn't change.

6. **Surface the open decisions to the user** (see "Decisions awaiting user" below) using AskUserQuestion. Don't proceed to scaffolding without answers — these shape the Phase 0 output.

7. **Scaffold the Phase 0 sub-roadmap** using `~/.claude/skills/orchestrate-roadmap/templates/phase-0-scaffolder.md` (now v2). This is the **first real run of v2**. Dispatch via Agent with the full claim-verification clause + design-grounds drop reasoning + the new Step 0a biome.json pre-flight + idempotent gemini-consult.sh handling. Emit:
   - `docs/roadmap-disclosure.md` — the sub-roadmap with per-phase Files-to-edit, Files-NOT-to-touch, Design constraints, Verification.
   - `.claude/orchestrate-roadmap/state.json` — pre-initialized with the extraction phases AND `reflection: null` per phase (A14(b) — new in v2).
   - Fresh `friction-notes.md` / `lessons.md` / `skill-friction.md` / `runner-book.md` / `template-history.md` for this run (move e2e-harness-run artifacts under `.claude/orchestrate-roadmap/e2e-harness-run-archive/` first to preserve, default same as Icons run; orchestrate-roadmap will not auto-archive).
   - Update `config.json` for this run: `project_name`, `roadmap_doc_path`, `non_negotiables_for_executor` (drop e2e-harness-specific, add Disclosure-specific), `command_recovery_hints` (e2e-app + starter-workspace stay).
   - Keep `config.json` policy: `beta_mode: true`, `gemini_consult_before_unfixable: true`, stall watchdog at 25 min.

8. **Pre-flight commit the Phase 0 scaffold artifacts** (drift-fix patterns from prior runs apply).

9. **Invoke `/orchestrate-roadmap`.** This is the **first real run of v3.2**. Keep `beta_mode: true`; watch for new skill-friction observations especially around:
   - `templates/phase-0-scaffolder.md` v2 (A14 bundle) — did the 6 sub-changes generalize? Did Step 0a's biome.json check trip correctly (it should NOT — biome was R2-fixed last session)? Did "skip if N/A" conditional language work for a non-deletion non-glyph candidate?
   - The `reflection: null` pre-init (A14(b) + A16) — does Reflection's update of the field work cleanly with the pre-initialized null vs. legacy absent-field?
   - Stall watchdog (25 min) — Disclosure phases should be smaller than e2e-harness; alerts unlikely.

10. **Monitor.** Wall-clock estimate is moderate (2–3 phases × ~15–25 min each, plus drift audit). Disclosure is smaller-LOC than the harness scaffold (no whole new workspace), so individual phases run faster.

11. **Post-run beta loop.** Same as the prior two runs: read `.claude/orchestrate-roadmap/skill-friction.md`, propose `skill-amendments.md` for v3.2 → v3.3, user approves, apply. Re-evaluate A13 (auto-amend rule change deferred from v3.1 + v3.2) — if this run produces cross-phase SOFT-OBSERVATION rediscoveries, A13 may finally have enough signal.

12. **After Disclosure lands**, the next candidate question reopens. Likely: IDE-Style Behaviors (the bigger sibling section at `roadmap-interaction-primitives.md:697+`), or MCP Server. Not in scope for this handoff.

## Decisions awaiting user

These are genuine forks the next agent should AskUserQuestion before scaffolding. Defaults noted.

1. **Single run with 3 phases vs. split into useDisclosure-first then ShellRegionToggle+Reveal later?** The parent roadmap treats them as one candidate (line 685: "Disclosure primitives stay headless..."). Sub-primitives have natural ordering: `useDisclosure` is the headless engine; `<Reveal>` composes it with mount policy + transitions; `<ShellRegionToggle>` composes both + icons. **Default: ONE RUN, 3 phases** (1.1 useDisclosure, 1.2 Reveal + motion tokens, 1.3 ShellRegionToggle).

2. **Motion tokens — extend `src/tokens/foundation.css` or add a new `src/tokens/motion.css`?** The parent doc proposes `--shell-duration-fast`, `--shell-easing-standard`. Token discipline requires `pnpm tokens` regen of generated CSS, but foundation.css is hand-authored. **Default: extend `src/tokens/foundation.css`** (it already houses non-color tokens like `--shell-space-*`); only spin out a separate motion.css if Phase 1.2 grows beyond ~6 motion tokens. Verify foundation.css contents at scaffold time.

3. **Demo wiring — where does `<ShellRegionToggle>` get demonstrated?** The parent doc's defer-rationale references `examples/ide-demo/src/App.tsx:202` (file picker) — that file no longer exists (Phase 1.3 of e2e-harness run deleted ide-demo). The new home is one of: (a) extend `tests/e2e-app/` with a `/region-toggle` route (test infrastructure, not a consumer), (b) extend `examples/starter-workspace/` with a region-toggle button in its toolbar (canonical minimal consumer; sets a precedent for "future Disclosure consumers look here"), (c) both. **Default: BOTH** — the route in tests/e2e-app/ gates correctness; the starter-workspace addition demonstrates real-consumer ergonomics.

4. **`<Reveal mountPolicy>` enum values — final API?** Parent doc proposes `"lazy" | "always" | "unmount"`. The names imply: `lazy` = mount on first show, keep mounted after hide; `always` = mount on render, just visibility; `unmount` = mount on show, unmount on hide. **Default: ship as-proposed.** If naming feels wrong at audit time, surface alternatives (e.g., `"on-first-show" | "always" | "on-each-show"`) for user pick.

5. **`useDisclosure` API shape — exactly mirror `useShell()`'s controlled/uncontrolled pattern?** `useShell` accepts `collapsed` (controlled) + `defaultCollapsed` + `onCollapsedChange`. `useDisclosure({ id, initial, onChange })` from the parent doc is similar but uses different prop names. **Default: align with `useShell` for consistency** — `useDisclosure({ id, open?, defaultOpen?, onOpenChange? })` mirrors the project's existing controlled/uncontrolled convention. The parent doc's wording is illustrative; the convention should be exact.

6. **Naming for the roadmap phases.** Suggest `1.1 / 1.2 / 1.3` (fresh — new roadmap doc) OR `2.1 / 2.2 / 2.3` (continue numerically from e2e-harness run). **Default: fresh `1.1 / 1.2 / 1.3`** — new roadmap doc, file scope.

## Friction / lessons

Carry-forward from the e2e-harness-extraction run + Icons run that applies here:

- **v3.2 amendments are untested in a real run.** This is the first real run that exercises A14 (`templates/phase-0-scaffolder.md` v2's 6 sub-changes) and validates A16's pre-init `reflection: null` flow. Keep `beta_mode: true`. If Step 0a (NEW biome.json pre-flight check) emits a spurious SOFT-OBSERVATION, capture it for v3.3.
- **A14's idempotent Steps 8+9** mean the scaffolder will no-op the `gemini-consult.sh` copy this run (it's already in place). That's the success signal, not a bug.
- **Library is consumer-stable by design.** Disclosure ADDS primitives — that's intentional, but the existing surface (Shell, Panel, DockSurface, ToolRegistry, persistence) is NOT to be modified. New primitives co-locate cleanly in new directories under `src/`.
- **Harness LOC bar wisdom** (e2e-harness Phase 1.1's friction-note still valid): the 500-LOC re-decomposition trigger in the parent harness spec was a SPEC-CONTRADICTION — actual harness lands at 1538 src-LOC. For Disclosure's harness additions, expect ~50–150 LOC per route. Don't treat any soft LOC budget as a hard trigger without checking whether the spec's Files-to-edit list implicitly demands more.
- **Deletion-phase rule (A15)** is N/A for Disclosure (no deletions planned). But the `templates/phase-0-scaffolder.md` v2 still surfaces it as part of PRE-PUBLISH AUTHORING RULES; the scaffolder should skip it per its own conditional ("apply ONLY IF the candidate deletes...").
- **R2 (biome.json `.claude/worktrees/**` ignore)** landed last session. Step 0a's biome check should report OK, not MISSING.
- **Token discipline:** if new tokens are needed (`--shell-duration-fast`, `--shell-easing-standard`), they go in hand-authored `src/tokens/foundation.css` (NOT in the generated theme/style files). Run `pnpm tokens` to regen if foundation changes affect generated output (it probably doesn't; foundation tokens are direct vars). The Critic CHECK_4 will catch any `var(--shell-duration-fast)` reference that doesn't resolve in src/tokens/**.
- **Spec self-consistency check** (CHECK_8) is especially relevant for Disclosure because the parent roadmap is informal text, not a strict per-phase spec. The Phase 0 Scaffolder needs to author a roadmap doc with strictly enumerated Files-to-edit / Files-NOT-to-touch / Design-constraints / Verification for each of the 3 phases. The parent doc gives bullets; the scaffolder converts them into per-phase contracts.
- **No story-host.** AGENTS.md:21 still binds: no Storybook / Ladle / React Cosmos. Disclosure primitives get tested via the harness routes (tests/e2e-app/) + vitest unit tests, never a story host.

Carry-forward NOT applicable to Disclosure: nothing about demo deletion (Phase 1.3 of the prior run handled that — no demos exist to delete anymore besides starter-workspace, which stays).

## Status snapshot

```
origin/master:                9b48e8e (in sync with master; pushed end of e2e-harness session)
master:                       9b48e8e (clean working tree)
last completed run:           e2e-harness-extraction (Phase 1.1 + 1.2 + 1.3 + v3.2 beta loop). See RUN-COMPLETE.md.
e2e-harness-run status:       DEFERRED, NOT stale. All commits land + pushed; this candidate is paused, not abandoned.
next candidate:               Disclosure / Reveal Behavior Primitives
new roadmap doc to author:    docs/roadmap-disclosure.md (does NOT exist yet)
parent roadmap source:        docs/roadmap-interaction-primitives.md:675-695 (Disclosure section)
target Disclosure surface:    src/disclosure/ (NEW dir; useDisclosure hook + Reveal component + types + index.ts)
target ShellRegionToggle:     src/shell/shell-region-toggle.tsx (lives next to existing Shell code) OR src/disclosure/shell-region-toggle.tsx
target motion tokens:         src/tokens/foundation.css (extend; default per Decision #2)
harness route additions:      tests/e2e-app/src/routes/{disclosure-hook,reveal-mount-policy,region-toggle}.tsx
demos preserved (consumer):   examples/starter-workspace (canonical; +1 region-toggle button under Decision #3 default)
phases estimated:             3 (1.1 useDisclosure, 1.2 Reveal + motion tokens, 1.3 ShellRegionToggle)
phases LOC estimate:          50-150 src-LOC per phase + ~50-100 test-LOC per phase
skill version:                v3.2 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v2; troubleshooter v1, probe v1, amender v1)
skill in git:                 NO (~/.claude/skills/ is not a repo); template-history.md in shell-system is canonical change record
v3.2 amendments first-use:    A14 (phase-0-scaffolder v2 bundle), A16 (reflection field pre-init) — both untested in a real run; this is the first
deferred:                     A13 (auto-amend rule change). Re-evaluate after this run if cross-phase rediscoveries occur.
beta_mode:                    must stay TRUE for this run (validates v3.2 amendments in their first real exercise)
artifacts-dir archiving:      e2e-harness-extraction run artifacts (state.json, runner-book, lessons, friction-notes, skill-friction, skill-amendments, drift-audit, template-history) move to .claude/orchestrate-roadmap/e2e-harness-run-archive/ before fresh files emit for the Disclosure run
pre-run drift fix:            none needed; master is green + pushed
operational caveats:          NODE_OPTIONS=--max-old-space-size=8192 for pnpm lint (already in config.json:17); pnpm ready ~30s; biome ignores .claude/orchestrate-roadmap/** AND .claude/worktrees/** (the latter from R2 this run)
phase branches preserved:     phase/1.1-icon-primitives, phase/1.3-icons-migration (Icons run), phase/1.1-harness-scaffold, phase/1.2-migrate-specs, phase/1.3-delete-demos (e2e-harness run)
phase worktrees preserved:    .claude/worktrees/{phase-1.1-icon-primitives, phase-1.3-icons-migration, phase-1.1-harness-scaffold, phase-1.2-migrate-specs, phase-1.3-delete-demos} (remove with git worktree remove if cleaning)
session ahead of origin:      0 (just pushed; clean)
```
