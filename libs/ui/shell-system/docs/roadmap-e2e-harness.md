# Roadmap — e2e harness extraction

**Status:** SHIPPED. Phases 1.1 / 1.2 / 1.3 merged at commits `07aea9e`, `6eb014b`, `d9fd179`. Run artifacts archived to `.claude/orchestrate-roadmap/e2e-harness-run-archive/`. The three deleted demos (`examples/{ide-demo,story-workspace,db-explorer}`) live on only in the rebuild punch-list at [`docs/demo-issues-for-rebuild.md`](./demo-issues-for-rebuild.md); their replacement consumer reference shipped as `examples/showcase/`. This file is the historical roadmap spec — consult it for design rationale, not current state.
**Last updated:** 2026-05-19 (status header), 2026-05-17 (body)
**Author:** Phase 0 Scaffolder (`templates/phase-0-scaffolder.md` v1 — first real use)
**Date:** 2026-05-17
**Parent / candidate scope:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/e2e-extraction-audit.md`
**Operating handoff:** `/Users/ryanpederson/Cosmos/shell-system/handoff.md`
**Config:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/config.json`
**State:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/state.json`

## Prelude — locked user decisions

These were settled with the user before scaffolding. The roadmap encodes them verbatim; the orchestrator must not re-litigate.

1. **Harness location:** `tests/e2e-app/` (test infrastructure, not an example). `pnpm-workspace.yaml` adds `tests/*`. Workspace name: `e2e-app` so `pnpm --filter e2e-app e2e` works.
2. **Triage:** audit ships as-is — 11 MIGRATE + 3 DELETE + 0 vitest. Plus one new `tests/e2e-app/e2e/harness-composition.spec.ts` (~15 LOC) closing the "six Shell regions + ≥ 4 separators" coverage gap left by deleting `ide-demo/smoke.spec.ts`.
3. **Demo disposition:** DELETE all three (`examples/ide-demo`, `examples/story-workspace`, `examples/db-explorer`). Author `docs/demo-issues-for-rebuild.md` FIRST as the rebuild punch-list — that file is the price of deletion.
4. **Phase numbering:** fresh `1.1 / 1.2 / 1.3` (new roadmap doc; not a continuation of the Icons run).

## Decomposition rationale

Parent candidate scope (the audit) lists 11 migrations + 3 deletions + 9-route harness shape. Three sub-phases collapse cleanly out of that:

- **1.1** authors the harness shell (Vite + React + Playwright + workspace wiring + 9 minimum routes + the new composition smoke).
- **1.2** copies the 11 specs from demo `e2e/` directories into `tests/e2e-app/e2e/`, swapping `page.goto('/')` for the per-route URL and adding the route-specific wiring each spec asserts on. Spec assertions are byte-identical (config non-negotiable #6).
- **1.3** authors `docs/demo-issues-for-rebuild.md`, deletes the three demos, and prunes every config / docs reference to them.

**No design-grounds drops.** Extraction ships no new library primitives; every spec migrates an existing surface. The new `harness-composition.spec.ts` is intentional gap-closure (six regions + separator count) rather than premature abstraction.

**Drift findings from Phase 0 claim-verification:** none material. Library surface verified at master `eac635c`; demo-side toolbar labels and testids verified in source. One minor discrepancy logged to `skill-friction.md` ("starter-workspace LOC bar" — handoff said 247, actual is 252 src-LOC / 344 incl. config+e2e; treated as a soft bar around ~250 src-LOC, with the hard 500-LOC re-decomposition trigger preserved).

## Phase Map

| Phase | Depends on | Summary |
|---|---|---|
| 1.1 | — | Harness scaffold + composition smoke (Vite app at `tests/e2e-app/` + 9 minimum routes + harness-composition.spec.ts) |
| 1.2 | 1.1 | Migrate 11 specs into harness routes; route wiring grows to host each spec's surface |
| 1.3 | 1.2 | Capture `docs/demo-issues-for-rebuild.md`; delete the three demos; prune all references |

DAG declared in `state.json` per phase (`deps` arrays). The orchestrator picks next-pending-with-deps-met phase.

---

# Phase 1.1 — Harness scaffold + composition smoke

Stand up a new Vite + React + TypeScript + Playwright workspace at `tests/e2e-app/` that mirrors `examples/starter-workspace`'s shape (~252 src-LOC bar) and exposes 9 routes — one per harness target identified in the audit — each mounting the *minimum* library surface required so Phase 1.2 can drop in the corresponding spec without rewriting assertions. Wire the workspace into `pnpm-workspace.yaml` and root `package.json` `ready`. Author `tests/e2e-app/e2e/harness-composition.spec.ts` (~15 LOC) asserting all six `.shell-region-*` classes and `[role="separator"]` count ≥ 4 are present on the default route — this closes the coverage gap left by deleting `ide-demo/smoke.spec.ts` in Phase 1.3.

## Files to edit

- `tests/e2e-app/package.json` — new; workspace name `e2e-app`; scripts `dev`, `build`, `e2e`; deps: `shell-system` (workspace), `react`, `react-dom`, `dockview-react`; devDeps: `@playwright/test`, `@vitejs/plugin-react`, `vite`, `typescript`, `@types/react`, `@types/react-dom`
- `tests/e2e-app/tsconfig.json` — new; mirror `examples/starter-workspace/tsconfig.json`
- `tests/e2e-app/vite.config.ts` — new; mirror `examples/starter-workspace/vite.config.ts`
- `tests/e2e-app/playwright.config.ts` — new; mirror `examples/starter-workspace/playwright.config.ts`, `webServer` on a free port
- `tests/e2e-app/index.html` — new; root mount point
- `tests/e2e-app/src/main.tsx` — new; mount `<App />` into `#root`
- `tests/e2e-app/src/App.tsx` — new; route dispatcher reading `location.pathname` (in-app routing — no router dependency); maps the 9 routes to their per-route components; default `/` shows the composition route (six regions + separators) so the smoke spec works at root
- `tests/e2e-app/src/routes/dock-replace.tsx` — new; mounts `DockSurface` with 3 tabs (welcome + editor + outline) + buttons `Update editor params` and `Replace welcome with outline` wired to the `replaceDockPanel` helper
- `tests/e2e-app/src/routes/icons.tsx` — new; mounts a Shell with 4 panel-headers (Files / Inspector / Outline / Console) using the migrated icon primitives + 3 action buttons (Refresh / Clear console / New file)
- `tests/e2e-app/src/routes/context-menu-default.tsx` — new; mounts an outline panel in Shell.Right with `<Panel.ContextMenu><Panel.ContextMenu.Default /></Panel.ContextMenu>`
- `tests/e2e-app/src/routes/styles.tsx` — new; toolbar with 5 style buttons (`Set style {voyager,nautilus,meadow,observatory,lantern}`) + 2 theme buttons (`Set theme {default,ocean}`) + 2 mode buttons (`Set mode {dark,light}`) + a measurable panel-header and toolbar-item; hosts BOTH `styles.spec.ts` and `themes.spec.ts`
- `tests/e2e-app/src/routes/tool-catalog.tsx` — new; registry composed via `createToolRegistry` + `composeRegistries` with Node Map (force + tree configs) + Welcome; brainstorm mode; `AddToolMenu` mounted; toolbar buttons `Add tool` / `Brainstorm` / `Hierarchical (Tree)`
- `tests/e2e-app/src/routes/context-menu-async.tsx` — new; Outline + Characters + Stories panels with per-tool `contextMenu` descriptors (sync items for Outline/Characters; async Promise resolver for Stories); dispatches `story-workspace:tool-action` CustomEvent for action recording
- `tests/e2e-app/src/routes/story-persistence.tsx` — new; mounts `useStoryLayout` with 3 stories (lab-notebook, gilded-cage, undelivered) + story-switcher (testid `story-switcher`, buttons testid `story-switcher-<id>`) + dockview substrate + the actual v1→v2 migrator (port the migrator from `examples/story-workspace/src/use-story-layout.ts` — assertions stay byte-identical so the migrator behavior must match)
- `tests/e2e-app/src/routes/empty-panel.tsx` — new; empty-panel placeholder in a dockview group + `AddToolMenu` chooser flow + registry with `empty-panel` excluded from picks
- `tests/e2e-app/src/routes/workspace-shapes.tsx` — new; both dockview and traditional substrates behind a `shape-switcher` toolbar (testid `shape-switcher`, buttons `shape-switcher-{dockview,traditional}`); same registry serves both
- `tests/e2e-app/e2e/harness-composition.spec.ts` — new; ~15 LOC asserting six `.shell-region-{top,left,center,right,bottom,footer}` classes present + `page.locator('[role="separator"]').count()` ≥ 4 at `/`
- `tests/e2e-app/README.md` — new; one paragraph describing the harness purpose + a route table; explicit `THIS IS NOT A DEMO` note
- `pnpm-workspace.yaml` — extend `packages` to include `tests/*`
- `package.json` — root `ready` script: append `pnpm --filter e2e-app e2e` BEFORE the existing `pnpm --filter starter-workspace e2e` invocation (keep both); do NOT remove ide-demo e2e here — Phase 1.3 owns that prune

## Files NOT to touch

- `src/**` — library source is consumer-stable in this run (config non-negotiable #6 + #8); harness routes mount existing primitives, do not author new ones
- `src/tokens/**` — extraction adds no tokens
- `examples/starter-workspace/**` — the canonical minimal-consumer reference stays untouched
- `examples/ide-demo/**`, `examples/story-workspace/**`, `examples/db-explorer/**` — Phase 1.2 reads-only from these (copies specs out); Phase 1.3 deletes them
- `tsup.config.ts` — no new primitives ship, no CSS bundle changes
- `.claude/orchestrate-roadmap/**` — orchestrator-owned; biome ignored per R1

## Design constraints

- Use **file-system in-app routing** (a `switch` on `location.pathname` in `App.tsx`), not a router dependency. Audit + handoff are explicit: no new UI-lib deps.
- Each route mounts the **minimum** library surface needed to host its spec — no demo polish, no fake data, no welcome graphics. (Config non-negotiable #7.)
- LOC bar: scaffold + 9 minimal route components target ~250–400 src-LOC, mirroring `examples/starter-workspace` (252 src-LOC measured). **Hard re-decomposition trigger: > 500 src-LOC** (excluding e2e specs and generated files).
- Route mount components MUST host real library primitives via standard imports from `shell-system` — they are not story-host shells. (Config non-negotiable #5.)
- Harness routes do NOT reproduce the broken demo gestures the user flagged (e.g., "swap window does nothing", "update editor does nothing", "fail with good intentions"). If a spec exercises a button label the demo wired to a no-op, the harness wires that button to the actual library behavior the spec is asserting on. If the spec was passing against a no-op, that is a deferred discovery — capture as friction-note, do NOT fix in 1.1.
- The `story-persistence` route ports the v1→v2 migrator from `examples/story-workspace/src/use-story-layout.ts` verbatim into `tests/e2e-app/src/routes/story-persistence.tsx` (or a sibling file). The migrator is a real library-feature contract; copying preserves the assertion surface.
- React 19 patterns (config non-negotiable #3): one Suspense per async boundary, no `use(promise)`. The `context-menu-async` route's async resolver pattern needs `useEffect`-driven settle.
- Demo deletion is forbidden in 1.1. Stale references to `ide-demo`/`story-workspace`/`db-explorer` in root `package.json` `ready` script and `pnpm-workspace.yaml` are also forbidden in 1.1 — Phase 1.3 owns those edits.

## Verification

- `pnpm install` succeeds; new `e2e-app` workspace resolves
- `pnpm typecheck` green (including the new `tests/e2e-app/` workspace via `pnpm -r --filter "./tests/*" typecheck` if added; otherwise root `pnpm typecheck` covers `src/`, harness has its own `tsc --noEmit` in its package script)
- `pnpm build` green
- `pnpm --filter e2e-app e2e` green — only the new `harness-composition.spec.ts` runs at this phase (1/1 pass)
- `pnpm --filter starter-workspace e2e` STILL green (no regression in the canonical consumer reference)
- `pnpm --filter ide-demo e2e` STILL green (no regression; demos still exist at this phase)
- Each of the 9 routes returns a non-empty `<Shell>` (or relevant substrate) when visited — the orchestrator can confirm by `curl http://localhost:5174/<route>` against the running vite dev server, OR by adding a 1-second per-route presence assertion to `harness-composition.spec.ts` (acceptable; soft check)
- Root `pnpm ready` is green with the new `pnpm --filter e2e-app e2e` invocation inserted

## Shape (route dispatcher sketch)

```tsx
// tests/e2e-app/src/App.tsx — illustrative; actual implementation may vary
const routes: Record<string, React.ComponentType> = {
  '/': HarnessComposition,          // default — hosts harness-composition.spec.ts
  '/dock-replace': DockReplaceRoute,
  '/icons': IconsRoute,
  '/context-menu-default': ContextMenuDefaultRoute,
  '/styles': StylesRoute,            // hosts styles.spec.ts AND themes.spec.ts
  '/tool-catalog': ToolCatalogRoute,
  '/context-menu-async': ContextMenuAsyncRoute,
  '/story-persistence': StoryPersistenceRoute,  // hosts corruption-recovery.spec.ts AND story-switcher.spec.ts
  '/empty-panel': EmptyPanelRoute,
  '/workspace-shapes': WorkspaceShapesRoute,
};

const Route = routes[location.pathname] ?? routes['/'];
return <Route />;
```

## Probes

None. No new third-party API surface; Vite + Playwright + dockview-react are all already in use across the repo and pinned via `pnpm-lock.yaml`.

---

# Phase 1.2 — Migrate 11 specs into harness routes

Copy each of the 11 MIGRATE specs from its demo `e2e/` directory into `tests/e2e-app/e2e/`, swap `page.goto('/')` for the per-route URL, and grow the corresponding harness route to host whatever DOM / event surface the spec asserts on. Spec ASSERTIONS stay byte-identical (config non-negotiable #6). The 1/1 composition smoke from Phase 1.1 grows into 12/12 (11 migrated + 1 composition).

This phase has substantial parallelizable work — config allows `max_recursion_depth: 1`. If the Executor judges it cleaner, decompose into per-spec sub-phases (e.g., 1.2.a … 1.2.k); otherwise drive it as a single phase.

## Files to edit

- `tests/e2e-app/e2e/dock-surface-replace.spec.ts` — copied from `examples/ide-demo/e2e/dock-surface-replace.spec.ts`; nav target `/dock-replace`; 84 LOC; assertions byte-identical
- `tests/e2e-app/e2e/icons.spec.ts` — copied from `examples/ide-demo/e2e/icons.spec.ts`; nav target `/icons`; 121 LOC
- `tests/e2e-app/e2e/panel-context-menu.spec.ts` — copied from `examples/ide-demo/e2e/panel-context-menu.spec.ts`; nav target `/context-menu-default`; 128 LOC
- `tests/e2e-app/e2e/styles.spec.ts` — copied from `examples/ide-demo/e2e/styles.spec.ts`; nav target `/styles`; 254 LOC
- `tests/e2e-app/e2e/themes.spec.ts` — copied from `examples/ide-demo/e2e/themes.spec.ts`; nav target `/styles` (shared route with styles.spec.ts); 150 LOC
- `tests/e2e-app/e2e/tool-catalog.spec.ts` — copied from `examples/ide-demo/e2e/tool-catalog.spec.ts`; nav target `/tool-catalog`; 66 LOC
- `tests/e2e-app/e2e/context-menu.spec.ts` — copied from `examples/story-workspace/e2e/context-menu.spec.ts`; nav target `/context-menu-async`; 185 LOC
- `tests/e2e-app/e2e/corruption-recovery.spec.ts` — copied from `examples/story-workspace/e2e/corruption-recovery.spec.ts`; nav target `/story-persistence`; 128 LOC
- `tests/e2e-app/e2e/empty-panel.spec.ts` — copied from `examples/story-workspace/e2e/empty-panel.spec.ts`; nav target `/empty-panel`; 154 LOC
- `tests/e2e-app/e2e/story-switcher.spec.ts` — copied from `examples/story-workspace/e2e/story-switcher.spec.ts`; nav target `/story-persistence` (shared route with corruption-recovery.spec.ts); 218 LOC
- `tests/e2e-app/e2e/workspace-shapes.spec.ts` — copied from `examples/story-workspace/e2e/workspace-shapes.spec.ts`; nav target `/workspace-shapes`; 130 LOC
- `tests/e2e-app/src/routes/*.tsx` — Phase 1.1 routes grow with the route-specific DOM / event wiring each spec asserts on (testids, panel labels, custom-event dispatchers). The MINIMUM addition per spec — no demo polish.

## Files NOT to touch

- The original 11 spec files under `examples/{ide-demo,story-workspace}/e2e/` — leave them in place; Phase 1.3 deletes them when it deletes the demos
- `examples/{ide-demo,story-workspace,db-explorer}/src/**` — read-only references for porting wiring
- `examples/starter-workspace/**` — out of scope
- `src/**` — library source is consumer-stable (config non-negotiable #6 + #8)
- Spec assertion bodies — only the `page.goto(...)` line changes; every `expect()` byte-identical (config non-negotiable #6 — load-bearing)
- `pnpm-workspace.yaml`, root `package.json` — set up by 1.1; deletion-prune is 1.3

## Design constraints

- **Spec assertions stay byte-identical.** Copy file, change one line (`page.goto`), done. If a spec assertion appears to need adaptation, that is a friction-note: capture it and EITHER inline a one-shot helper in the harness route OR defer the spec — do NOT modify the assertion. (Config non-negotiable #6.)
- **Each route grows by the MINIMUM library surface its spec asserts on.** No demo polish, no fake data, no welcome graphics. Real `shell-system` primitive imports only.
- **No new library primitives.** If a primitive is missing for a spec to migrate cleanly, capture as friction-note. (Config non-negotiable #8.)
- **The async resolver pattern in `context-menu-async.tsx`** uses React 19's one-Suspense-per-async-boundary rule + `useEffect`-driven settle. No `use(promise)`. (Config non-negotiable #3.)
- **`story-persistence.tsx` hosts the real v1→v2 migrator** (ported from `examples/story-workspace/src/use-story-layout.ts`). `corruption-recovery.spec.ts` asserts on diagnostic warnings — the harness should NOT suppress them.
- **Recursive decomposition allowed** (`max_recursion_depth: 1`). Executor judgment whether to split into per-spec sub-phases. If split, dependencies form a fan: each 1.2.x depends on 1.1; 1.3 depends on all 1.2.x.
- **Total LOC ceiling:** harness src-LOC + route wiring grown for 11 specs should stay under the 500-LOC re-decomposition trigger. If it overruns, the harness is hosting too much demo-style polish — re-decompose.

## Verification

- `pnpm --filter e2e-app e2e` green — all 12 specs pass (11 migrated + 1 composition smoke from 1.1)
- `pnpm --filter ide-demo e2e` STILL green — the original specs remain in place at the demo until 1.3 deletes them
- `pnpm --filter story-workspace e2e` STILL green — same rationale
- `pnpm --filter db-explorer e2e` STILL green (its only spec is `smoke`, slated for deletion in 1.3 — but still green here)
- `pnpm --filter starter-workspace e2e` STILL green
- `pnpm typecheck`, `pnpm build`, `pnpm test` green
- Each migrated spec's nav target resolves to a route with the wiring required to satisfy the spec's assertions (no `page.goto` returning a 404; no spec timing out on missing testids)

## Probes

None — no new third-party API surface.

---

# Phase 1.3 — Capture demo issues + delete the three demos

Author `docs/demo-issues-for-rebuild.md` as the rebuild punch-list — a comprehensive list of known-broken demo gestures (from the handoff: "swap window does nothing", "update editor does nothing", "fail with good intentions", "way too much code") plus any additional issues surfaced by reading the demo source. This file is the price of deletion — author it FIRST. Then delete `examples/ide-demo/`, `examples/story-workspace/`, `examples/db-explorer/`. Then prune every config / docs reference to the deleted demos repo-wide (`pnpm-workspace.yaml` is unchanged — `examples/*` still matches starter-workspace + harvest via `tests/*`; root `package.json` `ready` drops `pnpm --filter ide-demo e2e`; `.claude/orchestrate-roadmap/config.json` `command_recovery_hints` drops the three dead invocations; `AGENTS.md` line 21 and line 58 update; `README.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `docs/TESTING.md`, `docs/feature-map.md`, `docs/ADR/0003-dockview-bridge-specificity.md` references are grep-audited and rewritten).

## Files to edit

- `docs/demo-issues-for-rebuild.md` — new; author FIRST. Sections: "Known-broken gestures (user-flagged)" (swap window does nothing, update editor does nothing, fail with good intentions, way too much code), "Demo-shape issues" (anything noticed reading the demo source — over-coupled `App.tsx`, mock data sprawl, etc.), "UX cues from demo authoring intent" (what each demo *was trying* to demonstrate, useful for a rebuild). Aim ~50–150 LOC. This file is the rebuild punch-list.
- `examples/ide-demo/` — DELETE entire directory (including `e2e/` — the 7 spec files there were copied to `tests/e2e-app/e2e/` in 1.2 with assertions byte-identical, so deletion is safe)
- `examples/story-workspace/` — DELETE entire directory (same rationale; 6 specs migrated in 1.2)
- `examples/db-explorer/` — DELETE entire directory (only spec was `smoke.spec.ts`, in the audit's DELETE bucket; no migration owed)
- `package.json` — `ready` script: drop ` && pnpm --filter ide-demo e2e`; keep ` && pnpm --filter starter-workspace e2e` and ` && pnpm --filter e2e-app e2e`. Confirm the `pnpm -r --filter "./examples/*" typecheck` segment still works (post-deletion `examples/*` is just `starter-workspace`)
- `pnpm-workspace.yaml` — leave `examples/*` (still matches starter-workspace + any future examples); confirm `tests/*` is in place from 1.1. NO change needed if both are already present.
- `.claude/orchestrate-roadmap/config.json` — `command_recovery_hints`: remove `pnpm --filter ide-demo e2e`, `pnpm --filter story-workspace e2e`, `pnpm --filter db-explorer e2e`. Keep `pnpm --filter e2e-app e2e` and `pnpm --filter starter-workspace e2e`.
- `AGENTS.md` — line 21: update "three example apps" phrasing to reflect the new reality (`examples/starter-workspace` as canonical consumer reference + `tests/e2e-app/` as test harness). Line 25: update `pnpm ready` description to remove `ide-demo e2e`, add `e2e-app e2e`. Line 58: replace "Visual contract tests go in `examples/ide-demo/e2e/`" with "Visual contract tests go in `tests/e2e-app/e2e/`" + drop the "do not gut it for the starter" sentence (the canary is now the harness).
- `README.md` — grep + rewrite demo references
- `ARCHITECTURE.md` — grep + rewrite demo references
- `ROADMAP.md` — grep + rewrite demo references
- `docs/TESTING.md` — grep + rewrite demo references
- `docs/feature-map.md` — grep + rewrite demo references
- `docs/ADR/0003-dockview-bridge-specificity.md` — grep + rewrite demo references (if these are descriptive history rather than load-bearing, may stay — Executor judgment, document in commit message)
- `docs/roadmap-icons-primitives.md` — grep, leave historical references intact (it's an archived completed roadmap); but if `pnpm --filter ide-demo e2e` appears as a still-prescriptive step, annotate

## Files NOT to touch

- `tests/e2e-app/**` — set up in 1.1+1.2; this phase only removes the upstream demos
- `examples/starter-workspace/**` — out of scope; remains the canonical minimal-consumer reference
- `src/**` — library source unchanged (config non-negotiable)
- `.claude/orchestrate-roadmap/icons-run-archive/**` — archived prior-run state; do not touch
- `.claude/orchestrate-roadmap/skill-friction.md`, `friction-notes.md`, `lessons.md`, `runner-book.md`, `template-history.md` — orchestrator owns these; do NOT edit them as part of the deletion sweep

## Design constraints

- **Author `docs/demo-issues-for-rebuild.md` FIRST.** Commit it (or stage it) BEFORE running any `rm -rf examples/...`. Config non-negotiable #9 — user explicitly requested this as the price of deletion.
- **Grep-verify the prune.** After deletion + edits, `git grep -E "ide-demo|story-workspace|db-explorer"` returns ONLY:
  - Historical references in `RUN-COMPLETE.md`, `docs/roadmap-icons-primitives.md`, `.claude/orchestrate-roadmap/icons-run-archive/**`, `handoff.md`, `.claude/orchestrate-roadmap/e2e-extraction-audit.md`, and git history
  - The new `docs/demo-issues-for-rebuild.md` (intentionally references them)
  - No prescriptive `pnpm --filter <deleted-demo>` invocations anywhere
- **No new library primitives.** No `src/**` edits. (Same non-negotiables as 1.1+1.2.)
- **Pruning is repo-wide and surgical.** Don't rewrite docs prose beyond removing dead references; preserve historical context.

## Verification

- `docs/demo-issues-for-rebuild.md` exists, is committed BEFORE the `rm -rf` of any demo, and has at minimum the four user-flagged gestures captured
- `examples/ide-demo/`, `examples/story-workspace/`, `examples/db-explorer/` no longer exist on disk
- `examples/starter-workspace/` still exists and is untouched
- `tests/e2e-app/` still exists and tests still green
- `pnpm install` succeeds (no orphan workspaces; `pnpm-workspace.yaml`'s `examples/*` and `tests/*` resolve cleanly)
- `pnpm ready` green — runs `pnpm tokens && pnpm typecheck && pnpm check && pnpm lint && pnpm build && pnpm test && pnpm -r --filter "./examples/*" typecheck && pnpm --filter starter-workspace e2e && pnpm --filter e2e-app e2e` with no missing-workspace errors
- `git grep -E "ide-demo|story-workspace|db-explorer"` returns only the allowlisted historical / punch-list matches (no prescriptive references in active config / scripts / instructional docs)
- `.claude/orchestrate-roadmap/config.json` `command_recovery_hints` has been pruned of dead invocations

## Probes

None — pure deletion + grep-rewrite work.
