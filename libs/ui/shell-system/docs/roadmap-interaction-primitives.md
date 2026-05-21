# Interaction-Primitives Roadmap

**Status:** SHIPPED. All 6 phases completed across the dedup, disclosure, icons, e2e-harness, and IDE-style-behaviors runs. The `examples/story-workspace` demonstration was retired during the e2e-harness-extraction run; its primitive exercise now lives in `examples/showcase/` (consumer reference) and `tests/e2e-app/` (test harness). This file is the historical roadmap spec — consult it for design rationale.
**Last updated:** 2026-05-19 (status header)

**Scope**: shell-system primitives for tool-aware right-click context menus, in-place panel reconfiguration, versioned persistence, and one end-to-end demonstration (now in `examples/showcase/`). Out of scope: any consumer-app work (cosmos-creator-v2 et al.).

**How to use this file**: Each phase below has its own "**/plan prompt**" block. When you're ready to begin a phase, copy the block, type `/plan` in Claude Code, and paste. That kicks off a fresh `/plan` cycle that will plan and execute the phase in isolation. Phases are independent units — each ships to `master` on its own; no batching.

---

## Context

The dedup refactor is shipped. Next: add the foundational primitives shell-system needs to support **fully-composable, customizable workspaces** — chapter/scene-scoped views, mixed substrates (dockview + traditional React + custom CSS layouts), tool-aware right-click menus, user-configured panels, per-entity persistence with safe upgrades.

The cosmos-creator-v2 vision in `/Users/ryanpederson/Cosmos/grand-unified-cosmic-mcp-server/docs/` is the **motivating use case** — not in-scope work. shell-system is meant to be reusable across non-Cosmos consumers (starter-workspace, ide-demo, story-workspace, db-explorer). Drag cosmos-specific abstractions in and the "Narrow primitives" rule (AGENTS.md:11) plus ADR-0002 type-erasure both break. Primitives stay product-agnostic; consumers wire to their domain.

Six phases. Five ship primitives; the sixth proves them together in `examples/story-workspace`. Each is independently shippable, independently testable via `pnpm ready`.

---

## Branch & Worktree Workflow

Every phase below is implemented on a **dedicated git worktree + branch**. The phase only merges to `master` once `pnpm ready` is green and the user has approved the diff.

**Per-phase workflow**:
1. Create an isolated worktree under `.claude/worktrees/<phase-name>/` on a new branch (suggested branch names below). The Claude Code `EnterWorktree` tool, or `git worktree add`, both work.
2. (If pnpm doesn't auto-link node_modules in the worktree) run `pnpm install` inside the worktree.
3. Implement the phase entirely within the worktree.
4. Run `pnpm ready` until green — that's the gate per AGENTS.md:24.
5. Open a PR (or fast-forward merge to `master`) only after the gate passes AND the user reviews the diff.
6. After merge, exit the worktree (keep or remove per preference).

**Suggested branch names per phase**:
- Phase 1 → `phase/1-context-menu-types`
- Phase 2a → `phase/2a-context-menu-seam`
- Phase 2b → `phase/2b-context-menu-default`
- Phase 3 → `phase/3-replace-dock-panel`
- Phase 4 → `phase/4-versioned-storage`
- Phase 5a → `phase/5a-story-workspace-menus`
- Phase 5b → `phase/5b-story-workspace-empty-panel`
- Phase 5c → `phase/5c-story-workspace-layouts`
- Phase 5d → `phase/5d-story-workspace-substrates`

**The roadmap itself** (this file) lives on `master` and is updated only when a phase's outcome necessitates a change to scope or sequencing.

---

## Design Principles (the no-slop guardrails)

These apply to every phase. Call out violations before merging.

1. **Narrow primitives, explicit composition** (AGENTS.md:9-11). No "WorkspaceManager" mega-component, no implicit substrate inference, no lifecycle hooks on tools.
2. **Type-erasure at the registry boundary stays** (ADR-0002). Entity-binding never lives in `ToolDescriptor`. `params: unknown` is the contract.
3. **No new UI-lib deps in shell-system** (AGENTS.md:20). Consumers supply menu chrome; shell-system provides the wiring + a tiny hand-rolled default for examples.
4. **React Compiler handles memoization.** `eslint-plugin-react-compiler` is enabled. No reflexive `useMemo`/`useCallback`. Memoize only at explicit external-state boundaries.
5. **`useTransition` defers rendering, not Promises.** Async menu actions use plain pending state + `aria-busy`. Suspense lives in exactly one place: async menu-item resolution.
6. **`useSyncExternalStore` over Zustand** for any future external state. ~30-line factory, selector-functions-from-day-one. (None ships in shell-system in this roadmap — but if one ever does, this is the shape.)
7. **Discriminated unions over booleans** for menu items, layout shapes, persistence payloads.
8. **Version every persistence shape** with explicit migrate-or-discard. Layouts, saved configurations, future template-shaped payloads — all carry `version` from day one.
9. **`pnpm ready` is the gate** (AGENTS.md:24). No phase ships without it green.
10. **Substrate-agnosticism is load-bearing.** Tools are `({params}) => JSX`, never `({params, dockApi})`. The catalog works inside `<DockSurface>`, plain `<Panel>`s, `<SplitSurface>` panes, or custom CSS layouts.
11. **Token discipline.** Any new CSS consumes existing tokens via the `-color` aliases for color (`--shell-bg-2-color`, `--shell-fg-color`, `--shell-fg-muted-color`, `--shell-border-color`, `--shell-accent-color`, `--shell-accent-line`) and the direct vars for geometry (`--shell-space-{1,2}`, `--shell-radius-input`, `--shell-text-{xs,sm}`, `--shell-weight-label`, `--shell-letter-spacing-label`, `--shell-size-*`). Mirror the precedent set by `src/tool-catalog/add-tool-menu.css` and `src/panel/panel.css`. Hard-coded color/spacing literals are a smell. If a needed token doesn't exist: add to `tokens/<axis>/<file>.json` per AGENTS.md "New token" pattern (color → `tokens/themes/`, geometry/typography → `tokens/styles/voyager.json` plus per-style overrides), then `pnpm tokens` regenerates `src/tokens/**`. **Never hand-edit `src/tokens/**`** (AGENTS.md:31; outputs wiped on every regen). The style/theme content-purity invariant in `tests/architecture-invariants.test.ts:142-172` will fail loudly if you put color tokens in styles or geometry tokens in themes.

---

## Phase Map

| # | Goal | Primary files | Branch | Depends on |
|---|---|---|---|---|
| 1 | `contextMenu` field on `ToolDescriptor` (type-only) + `DockTool` JSDoc clarification | `src/tool-catalog/types.ts`, `src/tool-catalog/index.ts` | `phase/1-context-menu-types` | — |
| 2a | `<Panel.ContextMenu>` trigger seam + `usePanelContextMenu` hook | `src/panel/panel-context-menu.tsx` (new), `src/panel/panel.tsx` | `phase/2a-context-menu-seam` | 1 |
| 2b | Minimal default menu renderer (examples-only chrome, not a contract) | `src/panel/panel-context-menu-default.tsx` (new) | `phase/2b-context-menu-default` | 2a |
| 3 | `replaceDockPanel(api, id, newSpec, {tools})` helper for in-place panel mutation | `src/dock-surface/dock-surface.tsx`, sibling helper | `phase/3-replace-dock-panel` | — |
| 4 | `useVersionedStorage(key, version, migrate)` primitive; `useLocalStorageLayout` refactored to use it | `src/persistence/use-versioned-storage.ts` (new), `src/persistence/use-local-storage-layout.ts` | `phase/4-versioned-storage` | — |
| 5 | End-to-end demonstration in `examples/story-workspace` (4 sub-deliverables: 5a–5d) | `examples/story-workspace/**` | `phase/5a-…` through `phase/5d-…` | 1, 2a, 2b, 3, 4 |

**Parallelism**: 1, 3, 4 touch disjoint files and can ship in any order. 2a needs 1. 2b needs 2a. 5 waits for whichever primitives its sub-deliverables exercise.

---

## React 19 Patterns — What to Use, What to Skip

| Pattern | Where to use | Where NOT to use |
|---|---|---|
| `useSyncExternalStore` | Future external-state primitives (none in this roadmap) | Internal state; props |
| `<Suspense>` | Phase 2a async menu-item resolution (one boundary) | Anywhere else |
| `useTransition` | Not used in this roadmap | Async action invocation; remount-triggering state changes |
| `useDeferredValue` | Not used in this roadmap | "Just in case" placement |
| `use()` (in-render Promise) | Possibly Phase 2a if it fits more cleanly than the resolver pattern | Anywhere with a sync alternative |
| Error boundary | Phase 2a per-item | Mid-tool internals |
| React Compiler trust | Default everywhere — skip manual `useMemo`/`useCallback` | External-state subscribers; refs; ctx pinning at click-time (manual ref) |

---

## Out of Scope (Explicitly)

- **Anything specific to cosmos-creator-v2 or any other consumer app.** Including entity-binding type wrappers, workspace-template product schemas, right-click menu *items* themselves, cross-panel selection stores, route-level layout choices, Supabase integration. Consumer adoption is a separate concern at a separate time.
- Entity-binding as a first-class concept on `ToolDescriptor` / `ToolConfiguration` — type-erasure stays (ADR-0002).
- Async tool registry sources (lazy `Promise<ToolCatalog>`) — already documented as a consumer pattern in `composeRegistries` JSDoc.
- Plugin-system provenance tracking (`registry.getSource(toolId)`) — explicitly disclaimed in `composeRegistries` JSDoc.
- Renaming `DockTool` to `Tool` / `ShellTool` — JSDoc clarification only (folded into Phase 1).
- Cross-panel coordination primitives in shell-system. Stays a consumer-app concern per `06-shell-and-tools.md:160-162` + AGENTS.md "hidden runtime coordination" forbidden patterns.
- Workspace-template type abstractions in shell-system. Consumers ship their own discriminated unions; `useVersionedStorage` is the seam.
- Live UI builder / drag-to-rearrange — dockview already covers this within `<DockSurface>`.

---

# Phase 1 — `contextMenu` Type Seam on `ToolDescriptor`

**Goal**: Open the type seam for tool-aware context menus without shipping any UI. Tools can begin declaring menus immediately; runtime catches up in Phase 2.

**Branch**: `phase/1-context-menu-types`.

**Shape**:
```ts
export interface ContextMenuCtx<TParams = unknown> { panelId: string; toolId: string; params?: TParams; }
export type ContextMenuItem<TParams = unknown> =
  | { kind: 'action'; id: string; label: string; icon?: React.ReactNode;
      run: (ctx: ContextMenuCtx<TParams>) => void | Promise<void>; disabled?: boolean }
  | { kind: 'separator' }
  | { kind: 'submenu'; label: string; items: ContextMenuItem<TParams>[] };

export interface ToolDescriptor<TParams = unknown> {
  // ...existing
  contextMenu?:
    | ContextMenuItem<TParams>[]                                          // static
    | ((ctx: ContextMenuCtx<TParams>) => ContextMenuItem<TParams>[]       // sync or async resolver
                                       | Promise<ContextMenuItem<TParams>[]>);
}
```

One callable resolver shape covers static / sync-callback / async. Resists discriminant proliferation.

**Files to edit**: `src/tool-catalog/types.ts`, `src/tool-catalog/index.ts`, `tests/tool-catalog.test.tsx` (type-tests), `tests/architecture-invariants.test.ts:31-54` (expected-exports list). Then `pnpm docs` regenerates `docs/feature-map.md` + `docs/public-api.md`.

**Files NOT to touch**: any UI primitive; any other tool-catalog file's runtime; example apps.

**Risks**: discriminant proliferation (lock to `action | separator | submenu`); breaking ADR-0002 by adding entity-specific types to the ctx (don't — ctx stays product-agnostic).

**Verification**: `pnpm ready` green; type-tests cover new types; architecture-invariants extended; docs regenerated; no behavior change in any example.

### /plan prompt for Phase 1

> Copy the block below into `/plan` to begin Phase 1.

```
Plan and execute Phase 1 of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md for full context, design principles, branch+worktree workflow, and out-of-scope list).

Workflow: create a worktree on branch `phase/1-context-menu-types` (use EnterWorktree or git worktree add). All edits in the worktree. Run `pnpm install` in the worktree if node_modules isn't already linked. Merge to master only after `pnpm ready` is green AND the user reviews the diff.

Phase 1 goal: Add a `contextMenu` field to `ToolDescriptor` — TYPE ONLY, no runtime UI yet. Single resolver shape supports static array, sync callback, or async resolver returning a Promise. While here, add a one-line JSDoc clarification to `DockTool` reading "substrate-agnostic — usable in <DockSurface> or anywhere a <ToolHost> lives."

Shape (see roadmap §Phase 1 for the canonical form):
- `ContextMenuCtx<TParams>` with panelId, toolId, params
- `ContextMenuItem<TParams>` discriminated union locked to action | separator | submenu (do NOT add checkbox/radio/heading variants — explicitly out of scope until a real need surfaces)
- `ToolDescriptor.contextMenu?: items[] | ((ctx) => items[] | Promise<items[]>)`
- Action items: `run: (ctx) => void | Promise<void>` (async-first)

Files to edit:
- src/tool-catalog/types.ts (add the types)
- src/tool-catalog/index.ts (export new types)
- tests/tool-catalog.test.tsx (expect-type assertions for static / sync-callback / async-resolver cases)
- tests/architecture-invariants.test.ts:31-54 (extend expectedExports list)
- Then `pnpm docs` to regenerate docs/feature-map.md + docs/public-api.md.

Files NOT to touch: src/panel/*, src/dock-surface/*, src/persistence/*, examples/**.

Design constraints (from roadmap §Design Principles):
- ADR-0002 type-erasure preserved (`<any>` at registry boundary stays)
- `ContextMenuCtx` stays product-agnostic — no entityId, no entityKind
- React 19 best practices: ctx fields all sync-readable; async is via the resolver Promise

Verification: pnpm ready green (typecheck + biome + eslint zero-warnings + tests + build + examples typecheck + e2e); type-tests pass; no runtime change anywhere; docs auto-regen committed alongside.

Read the roadmap file first, then plan in detail.
```

---

# Phase 2a — `<Panel.ContextMenu>` Trigger Seam + `usePanelContextMenu` Hook

**Goal**: The load-bearing runtime primitive. `<Panel>` raises a context-menu event; the slot resolves items (static or async) against the registry and current panel context; consumers render whatever chrome they want via a children-as-render-prop pattern.

**Branch**: `phase/2a-context-menu-seam`.

**Shape**:
- `<Panel.ContextMenu registry={...} toolId={...} params={...}>{(state) => <YourChrome {...state} />}</Panel.ContextMenu>` — peer slot to `<Panel.Header>` and `<Panel.Body>` (compound pattern, `src/panel/panel.tsx:40-69`).
- Render-prop receives `{ items, position, status: 'idle' | 'loading' | 'ready' | 'error', pending: Set<string>, dismiss }`.
- Internal `<Suspense>` boundary wraps async resolver; status reflects loading.
- Pending action state via plain `useState`; **not** `useTransition`.
- `usePanelContextMenu(items)` hook for tools to contribute additional items at render time; merged with descriptor items at resolve time.
- Ctx pinned at click-time so an in-flight action survives panel replacement (Phase 3).
- Per-item error boundary: a single thrown action doesn't tear down the menu.

**Files to edit**: `src/panel/panel-context-menu.tsx` (new), `src/panel/panel.tsx` (compound peer wiring), `src/panel/index.ts` (export), `tests/panel-context-menu.test.tsx` (new), `tests/architecture-invariants.test.ts` (export list).

**Risks**: `onContextMenu` event-merge order via `src/internal/slot.ts:64-77` could conflict with a tool body that prevents default. Test with a tool body that absorbs `contextmenu` events.

**Verification**: tests cover sync/async/error/pending/ctx-pin/hook-merge paths; `pnpm ready` green.

### /plan prompt for Phase 2a

```
Plan and execute Phase 2a of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). Phase 1 must be done first (the contextMenu type seam on ToolDescriptor).

Workflow: create a worktree on branch `phase/2a-context-menu-seam`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 2a goal: ship the runtime trigger seam — `<Panel.ContextMenu>` slot (peer to Panel.Header / Panel.Body) plus a `usePanelContextMenu(items)` hook for tools to contribute runtime items. Render-prop pattern; consumers supply menu chrome. Async-first via a single internal Suspense boundary around resolver. NOT shipping a default renderer (that's Phase 2b).

Shape (see roadmap §Phase 2a for the canonical form):
- `<Panel.ContextMenu registry={...} toolId={...} params={...}>{({items, position, status, pending, dismiss}) => ...}</Panel.ContextMenu>`
- status: 'idle' | 'loading' | 'ready' | 'error'
- pending: Set<string> — action ids currently awaiting their `run` Promise
- usePanelContextMenu(items) hook merges runtime items with descriptor.contextMenu
- ctx pinned at click-time, NOT resolve-time (so panel replacement doesn't strand the action)

React 19 / async constraints (from roadmap §React 19 Patterns):
- ONE Suspense boundary (around async resolver). No Suspense elsewhere.
- Pending action state via plain useState — NOT useTransition (Promises ≠ deferred renders).
- React Compiler memoization, no manual useMemo unless at an external-state boundary.
- Per-item error boundary; a thrown action shows inline, menu stays usable.

Files to edit:
- src/panel/panel-context-menu.tsx (NEW — the primitive)
- src/panel/panel.tsx (compound peer wiring — review src/panel/panel.tsx:40-69 first)
- src/panel/index.ts (export)
- tests/panel-context-menu.test.tsx (NEW)
- tests/architecture-invariants.test.ts:31-54 (expected-exports list)
- pnpm docs to regen

Files NOT to touch: src/dock-surface/*, src/tool-catalog/* runtime, examples/**.

Design constraints:
- No new UI-lib deps (AGENTS.md:20). Render-prop only; no built-in chrome.
- Verify src/internal/slot.ts:64-77 event-merge order doesn't conflict with tool-body contextmenu suppression — write a test with a tool body that absorbs contextmenu events.

Verification: tests/panel-context-menu.test.tsx covers sync items, async items with Suspense, action pending tracked, error boundary catches throws, dismiss closes, ctx-pinning survives panel replacement (mock the panel-replace scenario), usePanelContextMenu items merge. pnpm ready green.

Read the roadmap file first, then plan in detail.
```

---

# Phase 2b — Minimal Default Menu Renderer

**Goal**: Ship a tiny accessible hand-rolled menu chrome for examples so right-click "just works" in `ide-demo` / `story-workspace` / `starter-workspace`. Consumers will supply their own chrome — this default is starter ergonomics, not a contract.

**Branch**: `phase/2b-context-menu-default`.

**Shape**: `<Panel.ContextMenu.Default>` (or named export — decide at plan time) wired as `children` of `<Panel.ContextMenu>` in examples. Keyboard nav (Arrow / Home / End / Escape / focus trap). Dismissed on outside-click. Default rendering: **inline within the `<Panel>` subtree** (NOT a document-body portal — see Risks below). Token-styled via the `-color` aliases (`--shell-bg-2-color`, `--shell-fg-color`, `--shell-fg-muted-color`, `--shell-border-color`, `--shell-accent-color`, `--shell-accent-line`) plus geometry vars (`--shell-space-*`, `--shell-radius-input`, `--shell-text-*`, `--shell-weight-label`, `--shell-letter-spacing-label`). Mirror `src/tool-catalog/add-tool-menu.css`. ~150 lines max (component + CSS).

**Files to edit**: `src/panel/panel-context-menu-default.tsx` (new), `src/panel/panel-context-menu-default.css` (new — sibling CSS file per AGENTS.md:47 primitive convention), `src/panel/index.ts`, examples wired to use it, e2e test for keyboard nav.

**Risks**:
- Scope creep — adding checkboxes, badges, hotkey hints. Resist.
- **Portal-vs-inline trade-off**: a `document.body`-portaled menu loses the Shell root's `.shell-theme-*` / `.shell-mode-*` / `.shell-style-*` class cascade — `var(--shell-bg-2-color)` and friends won't resolve and the menu renders unstyled (or worse, with browser defaults). Default to inline rendering inside the `<Panel>` subtree to inherit the cascade for free. Only consider portaling if z-index / `overflow: hidden` clipping issues actually appear in practice, and if so add a `<Shell.PortalRoot>` primitive in a follow-up rather than copying classes by hand.
- New tokens: if a menu-specific spacing/radius/size token is genuinely needed (e.g., `--shell-size-menu-min`), add to `tokens/styles/voyager.json` and any non-baseline style files per AGENTS.md "New token" — do NOT inline literals. Color additions go in `tokens/themes/`. Run `pnpm tokens`. The style/theme content-purity invariant catches mis-placement.

**Verification**: ide-demo right-click renders the default; e2e test confirms keyboard reachability of every item.

### /plan prompt for Phase 2b

```
Plan and execute Phase 2b of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). Phase 2a must be done first.

Workflow: create a worktree on branch `phase/2b-context-menu-default`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 2b goal: ship a minimal accessible default menu renderer for shell-system examples. NOT a public-chrome contract — consumers like cosmos-creator-v2 will use their own design-system menus; this default exists so right-click "just works" in ide-demo / story-workspace / starter-workspace.

Scope: ~150 lines max (component + CSS). Keyboard nav (Arrow, Home, End, Escape, focus trap on open). Dismissed on outside-click. **Default rendering: inline within the `<Panel>` subtree (NOT a document-body portal)** — portals lose the Shell root's `.shell-theme-*` / `.shell-mode-*` / `.shell-style-*` class cascade and the `var(--shell-…-color)` lookups break. Only switch to portaling if z-index / `overflow:hidden` clipping issues actually appear, and if so add a `<Shell.PortalRoot>` primitive in a follow-up rather than copying theme classes by hand. No external dep.

Surfaces from Phase 2a's render-prop:
- items, position, status: 'idle' | 'loading' | 'ready' | 'error'
- pending: Set<string> — show aria-busy on rows whose action id is in this set
- dismiss — called on Escape, outside-click, item-action complete

Token discipline (CRITICAL — see roadmap §Design Principles #11):
- Mirror `src/tool-catalog/add-tool-menu.css` as the precedent for shell-system menu styling.
- Color tokens use the `-color` aliases: `var(--shell-bg-2-color)`, `var(--shell-fg-color)`, `var(--shell-fg-muted-color)`, `var(--shell-fg-dim-color)`, `var(--shell-border-color)`, `var(--shell-accent-color)`, `var(--shell-accent-line)`. NOT raw `--shell-bg-2`.
- Geometry/typography use direct vars: `var(--shell-space-1)`, `var(--shell-space-2)`, `var(--shell-radius-input)`, `var(--shell-text-sm)`, `var(--shell-text-xs)`, `var(--shell-weight-label)`, `var(--shell-letter-spacing-label)`, `var(--shell-size-menu-min)` (already exists per add-tool-menu.css).
- No hard-coded color or spacing literals — that's a smell.
- If a menu-specific token is genuinely needed: add to `tokens/styles/voyager.json` (geometry) or `tokens/themes/*.json` (color) and run `pnpm tokens`. Never hand-edit `src/tokens/**` (AGENTS.md:31). The style/theme content-purity invariant in `tests/architecture-invariants.test.ts:142-172` will fail loudly if you put colors in styles or geometry in themes.

Files to edit:
- src/panel/panel-context-menu-default.tsx (NEW — component)
- src/panel/panel-context-menu-default.css (NEW — sibling CSS per AGENTS.md:47 primitive convention)
- src/panel/index.ts (export — decide naming: `<Panel.ContextMenu.Default>` compound chain OR named export — propose both in the plan)
- examples/ide-demo/src/App.tsx (wire one panel to use it for visual artifact)
- examples/ide-demo/e2e/panel-context-menu.spec.ts (NEW — keyboard nav reachability test)
- tests/architecture-invariants.test.ts:31-54 if new exports

Files NOT to touch: src/tool-catalog/*, src/dock-surface/*, src/persistence/*, examples that aren't ide-demo (story-workspace gets its own treatment in Phase 5). Do NOT hand-edit src/tokens/**.

Design constraints (from roadmap):
- No new UI-lib deps (AGENTS.md:20).
- No checkbox/radio/badge/hotkey-hint variants — resist scope creep.
- Token discipline (above) is non-negotiable.
- React Compiler memoization; no manual useMemo.

Verification: ide-demo right-click shows the default rendered correctly under default theme + at least one non-default style; e2e proves keyboard nav reaches every item including submenus; computed-style probe (or visual diff) confirms the menu picks up `--shell-bg-2-color` from the active theme; pnpm ready green; pnpm --filter ide-demo e2e green.

Read the roadmap file first, then plan in detail.
```

---

# Phase 3 — `replaceDockPanel` Helper

**Goal**: Mutate one DockSurface panel in place — change its `toolId`, `params`, `title` — without losing tab position, focus, or panel id. Mirrors the existing `addDockPanel` helper.

**Branch**: `phase/3-replace-dock-panel`.

**Shape**: helper `replaceDockPanel(api, id, newSpec, { tools })` mirroring `addDockPanel` at `src/dock-surface/dock-surface.tsx:123-141`. Two branches:
1. **Same `toolId`, only `params` change**: `panel.api.updateParameters(newSpec.params)`. Preserves scroll, focus, internal state.
2. **`toolId` changes**: `api.toJSON()` → splice panel entry → `api.fromJSON(updated)`. Full remount.

**Files to edit**: `src/dock-surface/dock-surface.tsx` (helper + export), `src/dock-surface/index.ts`, `tests/dock-surface-replace-panel.test.tsx` (new), `examples/ide-demo/e2e/` (assertion for position preservation).

**Risks**: `panel.api.updateParameters` availability at pinned dockview-react version — verify before implementation; fallback to full-replace if unavailable.

**Verification**: tests cover both branches; ide-demo e2e proves position preservation.

### /plan prompt for Phase 3

```
Plan and execute Phase 3 of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). No prior-phase dependencies — Phase 3 can ship independently.

Workflow: create a worktree on branch `phase/3-replace-dock-panel`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 3 goal: add `replaceDockPanel(api, id, newSpec, { tools })` helper that mutates one DockSurface panel in place without losing position. Mirrors the existing `addDockPanel(api, spec, { tools })` at src/dock-surface/dock-surface.tsx:123-141.

Two branches (branch on intent):
1. Same toolId, params-only swap → dockview's `panel.api.updateParameters(newSpec.params)` — preserves scroll/focus/internal state.
2. toolId changes → `api.toJSON()` → splice the matching panel entry → `api.fromJSON(updated)` — full remount, state loss expected (different component).

CRITICAL pre-implementation step: verify `panel.api.updateParameters` exists at the pinned dockview-react version. Read shell-system/package.json's dockview-react version and check dockview-react's exported types in node_modules. If unavailable, document the decision to use `toJSON → mutate → fromJSON` for both branches.

Files to edit:
- src/dock-surface/dock-surface.tsx (helper + export, neighbor of addDockPanel)
- src/dock-surface/index.ts (export)
- tests/dock-surface-replace-panel.test.tsx (NEW — covers both branches)
- tests/architecture-invariants.test.ts:31-54 (export list)
- examples/ide-demo/e2e/dock-surface.spec.ts or similar (assertion that triggering a replace preserves tab position and active state)
- pnpm docs to regen

Files NOT to touch: src/panel/*, src/tool-catalog/*, src/persistence/*.

Design constraints:
- Helper exported as a sibling to addDockPanel; same calling convention (api, id, newSpec, {tools}).
- Position preservation is the load-bearing invariant — pin it in the e2e test.
- No new dependencies. Use the dockview-react API surface that's already imported.
- Document the param vs full-spec branch decision in JSDoc.

Verification: tests/dock-surface-replace-panel.test.tsx covers both branches; ide-demo e2e proves position preservation; pnpm ready green.

Read the roadmap file first, then plan in detail.
```

---

# Phase 4 — `useVersionedStorage` Primitive + `useLocalStorageLayout` Refactor

**Goal**: Bake versioned-payload support into shell-system's persistence layer so every consumer's saved layouts and other persisted state can evolve safely. This is the cross-cutting concern that, left unaddressed, silently corrupts user state on the first shape change.

**Branch**: `phase/4-versioned-storage`.

**Shape**:
```ts
export interface VersionedStorageOptions<T> {
  currentVersion: number;
  migrate: (legacy: unknown, fromVersion: number) => T | null;  // null → discard, render fresh
  storage?: Storage;
  onMigrationFailure?: (key: string, fromVersion: number) => void;
}

export function useVersionedStorage<T>(
  key: string,
  fallback: T,
  options: VersionedStorageOptions<T>,
): [T, (next: T | ((prev: T) => T)) => void];
```

Storage payload: `{ version: number, data: T }`. Unversioned payloads treated as `v0`; migrator decides upgrade or discard.

**Files to edit**: `src/persistence/use-versioned-storage.ts` (new), `src/persistence/use-local-storage-layout.ts` (refactor to use the new primitive internally; public API unchanged), `tests/use-versioned-storage.test.ts` (new).

**Risks**: backward compatibility with already-saved unversioned payloads in existing example e2e fixtures — migration policy documented.

**Verification**: tests cover fresh / current / migration / discard / corruption / SSR; `useLocalStorageLayout` existing tests still pass; ide-demo + starter-workspace e2e green.

**Test-update clarification**: The canonical on-disk format declared above (`{ version, data }`) is the authoritative output of the write path. Two `useLocalStorageLayout` tests that previously asserted byte-level *write-path* output (the raw layout JSON) MUST be updated to assert the wrapped envelope (`{ version: 1, data: {...layout...} }`) — this is a correct, expected change because the spec mandates the envelope, not because the public API changed. The byte-level *read-path* test that hydrates from an unwrapped legacy payload (`window.localStorage.setItem(KEY, JSON.stringify(stored))`) MUST continue to pass unmodified — it is the actual backward-compat invariant for users with pre-Phase-4 entries in their browsers, and its preservation proves the v0 passthrough migrator works. If a future reviewer cites the earlier "existing tests still pass without modification" phrasing, prefer this clarification: only the read-path legacy-hydration tests are guaranteed unmodified; write-path byte assertions necessarily reflect the new envelope.

### /plan prompt for Phase 4

```
Plan and execute Phase 4 of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). No prior-phase dependencies — Phase 4 can ship independently.

Workflow: create a worktree on branch `phase/4-versioned-storage`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 4 goal: ship `useVersionedStorage(key, fallback, options)` as a general-purpose persistence primitive, then refactor `useLocalStorageLayout` to use it internally without changing its public API. Bakes safe migration into shell-system's persistence layer — the foundational fix for the silent-corruption risk every consumer would otherwise face independently.

Shape (canonical form in roadmap §Phase 4):
- VersionedStorageOptions<T> with currentVersion, migrate(legacy, fromVersion) → T | null, optional storage override, optional onMigrationFailure hook
- Return: [T, (next | (prev) => T) => void] — tuple matching useState / useLocalStorageLayout shape
- Payload shape: { version: number, data: T }
- Unversioned payloads → treated as v0; migrator decides
- Corrupt JSON → returns fallback, fires onMigrationFailure
- SSR-safe via typeof window === 'undefined' guard (match useLocalStorageLayout at src/persistence/use-local-storage-layout.ts:91)

Files to edit:
- src/persistence/use-versioned-storage.ts (NEW)
- src/persistence/use-local-storage-layout.ts (refactor — keep public API of `(key, fallback?) => [layout, setLayout]` IDENTICAL; just use useVersionedStorage internally with a passthrough migrator for v0 backward compat)
- src/persistence/index.ts (export new primitive)
- tests/use-versioned-storage.test.ts (NEW)
- tests/architecture-invariants.test.ts:31-54 (export list)
- pnpm docs to regen

Files NOT to touch: src/tool-catalog/*, src/dock-surface/*, src/panel/*, examples/** (existing useLocalStorageLayout consumers are unchanged because public API is unchanged).

Design constraints (from roadmap):
- Public useLocalStorageLayout API stays IDENTICAL — refactor is internal only.
- Migration is the load-bearing invariant: every persistence shape in shell-system (and downstream consumers) carries `version` from day one.
- React Compiler memoization; no manual useMemo.
- Synchronous against localStorage — no Suspense, no async.

Verification: tests/use-versioned-storage.test.ts covers fresh-state / current-version-read / prior-version-migrated / unknown-version-discarded-with-callback / corrupt-JSON-discarded / SSR-safe; useLocalStorageLayout existing READ-path tests (including the legacy-unwrapped hydration test) still pass without modification — this is the load-bearing backward-compat invariant; the two WRITE-path byte-level tests MUST be updated to assert the new envelope per the "Test-update clarification" note in §Phase 4 above; ide-demo + starter-workspace e2e green (proves existing persisted state still loads); pnpm ready green.

Read the roadmap file first, then plan in detail.
```

---

# Phase 5 — End-to-End Demonstration in `examples/story-workspace`

**Goal**: Prove the four primitive phases work in concert by extending `examples/story-workspace/` (the closest analogue to the north-star vision — stories/chapters/scenes themed) with the full pattern stack. Four sub-deliverables, each shippable independently after its prerequisite primitive lands.

**Branches**: `phase/5a-story-workspace-menus`, `phase/5b-story-workspace-empty-panel`, `phase/5c-story-workspace-layouts`, `phase/5d-story-workspace-substrates`.

### 5a — Right-click context menus

After Phases 1 + 2a + 2b land. Every tool in story-workspace declares a `contextMenu` (outline → "Add chapter," characters → "Add character," dockview panels → tool-specific verbs). At least one async resolver item (e.g., "Recent stories…" submenu). `<Panel.ContextMenu>` wired with the default renderer. Visual artifact + e2e test.

### 5b — Empty-panel placeholder + replace-in-place

After Phase 3 lands. Add an `empty-panel` placeholder tool to story-workspace's catalog with a `contextMenu` whose action opens an `<AddToolMenu>`-derived chooser; the chosen spec is passed to `replaceDockPanel`. Demonstrates: right-click empty → pick tool → panel becomes that tool, position preserved. The placeholder is a CONSUMER-defined tool, proving the pattern doesn't need shell-system support beyond existing seams.

### 5c — Per-story versioned layouts

After Phase 4 lands. story-workspace gains a "story switcher" with named stories, each with its own dockview layout, persisted under key `story.${id}.layout` via `useVersionedStorage`. Deliberate corruption of a stored payload demonstrates graceful fallback. A v1→v2 migration scenario included for didactic value.

### 5d — Mixed-substrate demonstration

A new route or layout variant where ONE workspace uses `<DockSurface>` in the center but plain CSS-grid panels in the right rail, and ANOTHER workspace uses no `<DockSurface>` at all — pure `<Panel>` + `<SplitSurface>` + `<ToolHost>`. Proves the architectural premise that substrates compose. Same registry serves both shapes.

**Files to edit**: `examples/story-workspace/src/**`, `examples/story-workspace/e2e/**`, possibly `examples/story-workspace/package.json` (no new shell-system deps; cosmos consumers will add their own design-system later).

**Risks**: scope creep within an example app. Each sub-deliverable must answer "what's the one new thing this proves?"

**Verification**: per sub-deliverable — visual artifact (screenshot) + at least one e2e test in `examples/story-workspace/e2e/`. `pnpm --filter story-workspace e2e` extends; `pnpm ready` stays green.

### /plan prompt for Phase 5a

```
Plan and execute Phase 5a of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). Phases 1, 2a, 2b must be done first.

Workflow: create a worktree on branch `phase/5a-story-workspace-menus`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 5a goal: extend examples/story-workspace to demonstrate the Phase 1+2a+2b right-click context menu seam end-to-end. Every tool in story-workspace's catalog declares a contextMenu; at least one tool exercises the async resolver shape; <Panel.ContextMenu> is wired in App.tsx with the default renderer from Phase 2b.

Scope:
- Per-tool contextMenu arrays for at least 3 existing tools (outline, characters, story-list)
- At least ONE async resolver item to prove the Suspense + loading-status path (e.g., "Recent stories…" submenu that simulates an async read)
- Wire <Panel.ContextMenu> on each panel in App.tsx using the Phase 2b default renderer
- e2e test: right-click each panel, assert the menu opens with the expected items, action click invokes the right effect

Files to edit:
- examples/story-workspace/src/catalog.ts (add contextMenu arrays to existing tool descriptors)
- examples/story-workspace/src/App.tsx (wire <Panel.ContextMenu> on each panel)
- examples/story-workspace/src/tools/* if a tool needs internal state for usePanelContextMenu (probably not for 5a)
- examples/story-workspace/e2e/context-menu.spec.ts (NEW)

Files NOT to touch: src/**/* (this is consumer-side only); other example apps.

Design constraints:
- The menu items are PRODUCT-AGNOSTIC story-workspace items (Add chapter, Add character) — they're not cosmos-creator-v2 items. story-workspace stays a generic story example.
- One async resolver to prove the path; resist over-decorating.
- Don't add new state-management dependencies; use plain useState if needed.

Verification: pnpm --filter story-workspace e2e green; visual artifact (screenshot in test output) shows the menu rendering against story-workspace's current theme; pnpm ready green.

Read the roadmap file first, then plan in detail.
```

### /plan prompt for Phase 5b

```
Plan and execute Phase 5b of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). Phase 3 must be done first; Phases 1+2a+2b should be done so the placeholder's context menu has somewhere to render.

Workflow: create a worktree on branch `phase/5b-story-workspace-empty-panel`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 5b goal: extend examples/story-workspace to demonstrate Phase 3's replaceDockPanel via an empty-panel placeholder pattern. Adds an `empty-panel` tool to the catalog whose contextMenu opens a tool chooser; selecting a tool calls replaceDockPanel to swap it in place with position preserved.

This proves: the placeholder is a CONSUMER-defined tool, not a shell-system feature. The pattern works entirely through existing seams (catalog + contextMenu + replaceDockPanel + AddToolMenu).

Scope:
- New `empty-panel` tool in story-workspace's catalog (id, label, component renders "Right-click to configure", contextMenu that opens an AddToolMenu-derived chooser)
- Wire one initial layout slot to start as an empty-panel
- The chooser action calls replaceDockPanel(api, panelId, newSpec, {tools}) — uses the `onReady` DockviewApi handle
- e2e test: panel renders empty, right-click → "Choose tool…" → pick Outline → panel becomes Outline tool AND retains its tab position

Files to edit:
- examples/story-workspace/src/catalog.ts (add empty-panel tool descriptor)
- examples/story-workspace/src/App.tsx (capture DockviewApi via onReady; wire the chooser flow)
- examples/story-workspace/src/tools/empty-panel.tsx (NEW — the placeholder component)
- examples/story-workspace/e2e/empty-panel.spec.ts (NEW)

Files NOT to touch: src/**/*; other example apps.

Design constraints:
- empty-panel is a CONSUMER tool, not a shell-system primitive. If you find yourself wanting to add a "placeholder" concept to shell-system itself, stop — that's out of scope and would violate AGENTS.md narrow-primitives rule.
- Use replaceDockPanel from Phase 3, not custom panel-removal-then-add (would lose position).
- The chooser is just an AddToolMenu rendered into a hand-rolled dialog — story-workspace can ship a minimal dialog component for this.
- Token discipline (roadmap §Design Principles #11): the placeholder component's "Right-click to configure" UI consumes shell-system tokens (`var(--shell-fg-muted-color)`, `var(--shell-space-2)`, `var(--shell-text-sm)`, etc.) — no hard-coded colors or spacing. The dialog component likewise. No new tokens unless an existing one truly doesn't fit; if needed, add to `tokens/<axis>/<file>.json` (color → themes, geometry → styles/voyager.json) and `pnpm tokens`.

Verification: pnpm --filter story-workspace e2e green; e2e proves tab position preserved across the swap; the placeholder visually inherits the active theme/style/mode (no hard-coded colors); pnpm ready green.

Read the roadmap file first, then plan in detail.
```

### /plan prompt for Phase 5c

```
Plan and execute Phase 5c of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). Phase 4 must be done first.

Workflow: create a worktree on branch `phase/5c-story-workspace-layouts`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 5c goal: extend examples/story-workspace to demonstrate Phase 4's useVersionedStorage. Adds a "story switcher" with named stories, each with its own dockview layout, persisted via useVersionedStorage with key `story.${id}.layout`. Includes a v1→v2 migration scenario for didactic value AND a deliberate corruption-recovery e2e test.

Scope:
- Story-switcher UI: a toolbar dropdown or sidebar list of named stories (3-4 example stories suffice)
- Each story's layout persisted under `story.${id}.layout` via useVersionedStorage with currentVersion: 2
- A migrate function that handles v1 → v2 layout shape (a small contrived shape change — e.g., adding a `metadata.createdAt` field to the layout envelope)
- Deliberate corruption test: e2e injects malformed JSON for one story's key, switches to that story, asserts the workspace falls back to fresh state gracefully (no crash, no console errors)
- The migration is documented inline so a future maintainer sees the v1→v2 example as a reference

Files to edit:
- examples/story-workspace/src/use-story-layout.ts (NEW — wraps useVersionedStorage with the migrate function)
- examples/story-workspace/src/App.tsx (wire the switcher; useStoryLayout for the active story)
- examples/story-workspace/src/stories.ts (NEW — story registry / names)
- examples/story-workspace/e2e/story-switcher.spec.ts (NEW)
- examples/story-workspace/e2e/corruption-recovery.spec.ts (NEW)

Files NOT to touch: src/**/*; other example apps.

Design constraints:
- useStoryLayout is a thin wrapper over useVersionedStorage — if it's a one-liner, don't ship the wrapper; inline. Only wrap if migration logic + key derivation justify it.
- The migration must be PURE — no side effects, no DOM access.
- React Compiler memoization; story switching should not thrash unrelated panels.
- Token discipline (roadmap §Design Principles #11): the story-switcher UI uses the existing `<Toolbar>` primitive where possible (already token-styled). Any custom CSS uses the `-color` aliases (`var(--shell-bg-2-color)`, `var(--shell-fg-color)`, etc.) and geometry vars (`var(--shell-space-*)`, `var(--shell-radius-input)`) — no hard-coded literals. Mirror `src/tool-catalog/add-tool-menu.css` for menu-style chrome.

Verification: pnpm --filter story-workspace e2e green; story-switcher e2e proves correct layout loads per story; corruption-recovery e2e proves fresh-state fallback; migration-scenario test proves v1 payload migrates to v2 cleanly; pnpm ready green.

Read the roadmap file first, then plan in detail.
```

### /plan prompt for Phase 5d

```
Plan and execute Phase 5d of the shell-system interaction-primitives roadmap (see /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md). No strict prior-phase dependency, but Phases 1+2a+3+4 should be done so 5d can showcase the full primitive surface.

Workflow: create a worktree on branch `phase/5d-story-workspace-substrates`. All edits in the worktree. `pnpm install` if needed. Merge to master only after `pnpm ready` is green AND user review.

Phase 5d goal: extend examples/story-workspace to demonstrate the mixed-substrate architectural premise. Add at least two distinct workspace shapes to one example app:
1. Dockview-center workspace: <DockSurface> in Shell.Center, plain <Panel>s + <SplitSurface> in Right rail (already partly demonstrated; extend it)
2. Pure-traditional workspace: NO <DockSurface> anywhere; just <Panel> + <SplitSurface> + <ToolHost> in a CSS-grid arrangement

Same tool registry serves both. The user can switch between workspace shapes via a toolbar control.

Scope:
- A workspace-shape selector (toolbar dropdown)
- At least 2 distinct shape components: one dockview-based, one pure-traditional
- Both render the same registry — proves substrate-agnosticism end-to-end
- e2e test: switch shapes, assert each shape renders correctly, switch back, assert state preserved per shape

Files to edit:
- examples/story-workspace/src/App.tsx (workspace-shape switcher; conditional render)
- examples/story-workspace/src/workspaces/dockview-workspace.tsx (NEW — extracted from current App)
- examples/story-workspace/src/workspaces/traditional-workspace.tsx (NEW — pure CSS-grid, no DockSurface)
- examples/story-workspace/e2e/workspace-shapes.spec.ts (NEW)

Files NOT to touch: src/**/*; other example apps.

Design constraints (from roadmap §Design Principles #10 + #11):
- Same registry serves both. Tools are ({params}) => JSX — never ({params, dockApi}). If a tool needs to differentiate "am I in dockview or a CSS grid," that's a smell.
- No new shell-system primitives. The whole point is proving existing primitives compose.
- Workspace-shape state can be a simple useState in App.tsx; no need for useVersionedStorage unless it's part of the same demo as 5c (cross-reference if 5c is done).
- Token discipline: the traditional-workspace's CSS-grid layout uses `var(--shell-space-*)` for gap/padding, `var(--shell-bg-1-color)` / `var(--shell-bg-2-color)` for surfaces — no hard-coded spacing or color literals. The shape selector consumes the existing `<Toolbar>` primitive (already token-styled). Verify both substrates render correctly under at least one non-default theme to prove the token cascade works in both shapes.

Verification: pnpm --filter story-workspace e2e green; workspace-shape switch demonstrably renders both substrates; same registry visibly works in both; both substrates pick up theme/style/mode tokens correctly; pnpm ready green.

Read the roadmap file first, then plan in detail.
```

---

## Critical Files (Cold-Context Reference)

**Files this roadmap touches** (across all phases):
- `src/tool-catalog/types.ts`, `src/tool-catalog/index.ts` — Phase 1
- `src/panel/panel-context-menu.tsx` (new) — Phase 2a
- `src/panel/panel.tsx` — Phase 2a
- `src/panel/panel-context-menu-default.tsx` (new) — Phase 2b
- `src/panel/index.ts` — Phases 2a + 2b
- `src/dock-surface/dock-surface.tsx`, `src/dock-surface/index.ts` — Phase 3
- `src/persistence/use-versioned-storage.ts` (new), `src/persistence/use-local-storage-layout.ts`, `src/persistence/index.ts` — Phase 4
- `tests/architecture-invariants.test.ts:31-54` — Phases 1, 2a, 2b, 3, 4 (export list)
- `examples/story-workspace/**` — Phase 5

**Files referenced (load-bearing, do not change)**:
- `src/internal/slot.ts:64-77` — event-merge order
- `src/types/layout.ts:22-36` — `SerializedShellLayout`
- `AGENTS.md:24` — `pnpm ready` gate
- `AGENTS.md:11, 20` — narrow-primitives and no-UI-lib rules
- `docs/ADR/0002-type-erased-tool-registry.md` — `<any>` boundary

---

## Phase Verification Summary

Each phase is "done" when:
- **1**: `pnpm ready` green; type-tests pass; architecture-invariants extended; docs regenerated; no behavior change.
- **2a**: `tests/panel-context-menu.test.tsx` covers sync/async/error/pending/ctx-pin/hook-merge; `pnpm ready` green.
- **2b**: ide-demo right-click renders default chrome with full keyboard nav; e2e confirms reachability; `pnpm ready` green.
- **3**: `tests/dock-surface-replace-panel.test.tsx` covers both branches; ide-demo e2e proves position preservation; `pnpm ready` green.
- **4**: `tests/use-versioned-storage.test.ts` covers fresh / current / migration / discard / corruption / SSR; `useLocalStorageLayout` tests unchanged; ide-demo + starter-workspace e2e green; `pnpm ready` green.
- **5a–5d**: per sub-deliverable, visual artifact + e2e in `examples/story-workspace/e2e/`; `pnpm --filter story-workspace e2e` green; `pnpm ready` repo-level green.

Each phase ships to `master` independently. 5a–5d may ship in any order after their prerequisite primitives.

---

## Future-Work Candidates (post-roadmap)

Items flagged during interaction-primitives work but **not committed** to this roadmap. Each is a candidate for a follow-up roadmap, not a sub-phase here.

### Candidate: Icon + UI-Interaction Affordance Primitives

**Problem.** `PanelAction`, `ToolDescriptor`, `ToolConfiguration`, and `ContextMenuItem` all expose an `icon?: React.ReactNode` slot, but the library ships zero icon content. Every example app (`ide-demo`, `story-workspace`, `db-explorer`) independently hand-rolls the same set of affordances using Unicode/emoji placeholders:

- `examples/ide-demo/src/App.tsx` — panel headers use 📁 / ⓘ / ≡ / ▶; panel-actions use `+` / `⟳` / `⌫`
- `examples/story-workspace/src/App.tsx` — panel headers use 📚 / ≡ / ⛬
- `examples/db-explorer/src/App.tsx` — panel headers use ⛁ / ≡ / ▤

Unicode/emoji rendering is brittle across platforms and fonts; it also doesn't theme via shell tokens.

**Constraint.** `AGENTS.md:20` forbids new UI-lib dependencies. Adopting `lucide-react` / `@radix-ui/icons` / `phosphor-react` is out.

**Candidate scope** (NOT committed):

- A small suite of hand-rolled inline-SVG icon primitives matching shell-system's token aesthetic (stroke width, sizing via `--shell-size-*` vars, color via `--shell-text-*-color` vars). Probable starting set: `Gear`, `Kebab`, `ChevronDown`, `ChevronRight`, `Close`, `Plus`, `Refresh`, `DragHandle`, `Folder`, `Info`, `Play`. ~10–12 icons.
- Optional `IconButton` interaction primitive — thin wrapper that composes a button affordance + size/color tokens + the icon slot (sub-case of `PanelAction` if it already covers this; revisit).
- `tests/icon-primitives.test.tsx` for size/color token wiring; e2e smoke that confirms icons render in all three example apps without layout shift.

**Design constraints that would apply:**

- All icons inline-SVG, no `<img>` / no font-icon hack / no external dep.
- Size driven by a shell token, not hardcoded `width="16"`.
- Color via `currentColor` so consumers theme via parent text color, not by passing prop overrides.
- ADR-0002 type-erasure unaffected (icons are inert React nodes; no registry boundary impact).

**Verification (hypothetical):** `tests/icon-primitives.test.tsx` covers size + currentColor wiring; example apps swap their emoji placeholders for the new primitives without layout shift; `pnpm ready` green.

**Defer rationale.** Phase 5 doesn't block on icons — story-workspace can demo with emoji as today. Promote this to a real phase after Phase 5d ships if the gap still feels load-bearing.

### Candidate: Disclosure / Reveal Behavior Primitives

**What's already in place.** `Shell` has region collapse built in: `useShell()` exposes `collapsed: ShellCollapsed`, `setCollapsed(region, value)`, and `toggle(region)` for the five region keys (`top`, `left`, `right`, `bottom`, `footer`). `onCollapsedChange` fires on every transition. This is the project's flagship show/hide primitive and is sufficient for the typical "side panel collapses" case. The Phase 2a `usePanelContextMenu` hook also internally manages its own open/close state. So basic Shell-level show/hide is NOT missing.

**Where the gap is.** Three sub-gaps surface as soon as a consumer wants disclosure outside the Shell's five regions:

1. **Declarative trigger binding.** Today: `<PanelAction icon={<Gear/>} onClick={() => toggle('right')} aria-pressed={!collapsed.right} aria-label="Toggle settings" />` — every consumer rebuilds the toggle + aria-pressed + label glue. Candidate primitive: `<ShellRegionToggle region="right" icon={<Gear/>} label="Toggle settings" />` (or a `useShellRegionToggle('right')` hook) that bundles the conventions and forwards into a `PanelAction`-shaped node.
2. **Ad-hoc disclosure.** For UI outside Shell regions (settings drawers, command palettes, transient popovers anchored to a panel header, multi-step wizards), every consumer reinvents `const [open, setOpen] = useState(false)` + the trigger/anchor/keyboard wiring. Candidate primitive: a `useDisclosure({ id, initial, onChange })` hook that returns `{ open, show, hide, toggle, getTriggerProps, getContentProps }` and composes cleanly with `PanelAction` / `ContextMenuItem`. Possibly paired with a tiny `<Reveal>` component that handles mount/unmount + enter/leave timing.
3. **Mount/visibility policy + transitions.** Show/hide today is instant `display: none` or unmount/remount. No primitive for "fade in over 150ms", "lazy-mount on first open", "keep mounted but visually hidden". This matters for tools with expensive subtrees (the Phase 5d mixed-substrate demo could pay this cost). Candidate: a `<Reveal mountPolicy="lazy" | "always" | "unmount">` wrapper that respects shell motion tokens (likely `--shell-duration-*` / `--shell-easing-*`, new tokens TBD).

**Constraint.** Same as the icons candidate: no new UI-lib deps. Disclosure primitives stay headless (state + a11y conventions only); CSS lives in shell-system token vars; no Radix / Headless UI / Ariakit adoption.

**Candidate scope** (NOT committed):

- `useDisclosure({ id, initial, onChange })` hook with the controlled/uncontrolled pattern Shell uses today.
- `<ShellRegionToggle region label icon>` or `useShellRegionToggle(region)` — declarative binding for the most common case.
- `<Reveal mountPolicy>` component handling enter/leave + lazy mount.
- New `--shell-duration-fast`, `--shell-easing-standard` tokens (extends existing token system; respects token discipline).
- Tests: `tests/use-disclosure.test.tsx` (state machine), `tests/reveal.test.tsx` (mount policy + reduced-motion respect), and an e2e in `examples/ide-demo` that toggles the right panel via a gear PanelAction.

**Defer rationale.** Phase 5 doesn't block on this either. Only one hand-rolled `useState(false)` exists across all three example apps today (`examples/ide-demo/src/App.tsx:202` — the file picker). The gap is forward-looking: it'll bite consumers building richer UIs on top of the shell. Promote after Phase 5d ships, and only if the icon primitives above are deferred or shipped — order should be Icons → Disclosure since `ShellRegionToggle` wants real icons to demo cleanly.

### Candidate: IDE-Style Behavior Primitives (Command Registry, Keybindings, Focus, Toast, Dialog)

**Industry reference points.** VS Code's workbench architecture, JetBrains IDE platform, and React Aria collectively define a small set of behaviors any IDE-shaped consumer expects:
- **Command palette / command registry.** Composable directory of named commands keyed by id; consumers (tools) contribute; UI (Cmd+Shift+P style search) consumes. VS Code's `IWorkbenchLayoutService` + command framework.
- **Keybinding registry.** Declarative `{ key, command, when }` bindings. Composes with commands.
- **Focus management / active-view tracking.** Which panel/tool currently "owns" the keyboard; routes shortcuts; restores on layout change.
- **Toast / notification.** Tool-emitted feedback; `aria-live` region; queueing.
- **Dialog / modal.** Confirm-delete, error reports; focus trap + restore + escape key + `aria-modal`.
- **Tooltip.** Hover/focus descriptors for icon buttons; `aria-describedby` wiring.

**What shell-system has today.** None of the above. The library has layout (`Shell`/`Panel`/`Splitter`/`DockSurface`), tool catalog (`ToolDescriptor`/`ToolRegistry`/`AddToolMenu`), context menus (Phase 2a/2b), persistence (`useLocalStorageLayout`, Phase 4 `useVersionedStorage`), and panel mutation (Phase 3 `replaceDockPanel`). Every IDE-style behavior listed above is currently DIY in consumer code.

**Where the gap will bite.** A real IDE-style consumer (cosmos-creator, or any tool that wants Cmd+Shift+P) currently:
- Wires Cmd+Shift+P themselves via raw `keydown`.
- Maintains a parallel command registry data structure.
- Picks `document.activeElement` heuristically to decide focus context.
- Writes a `Toaster` component from scratch.
- Picks a Dialog approach (react-aria? radix? hand-roll?) — incompatible with `AGENTS.md:20` no-UI-lib rule, so usually hand-rolls.

None of these block Phase 5 demos. They become load-bearing the moment a consumer ships beyond a static layout.

**Candidate scope** (NOT committed; treated as a follow-up roadmap, not one big phase):

| Primitive | Shape | ADR notes |
|---|---|---|
| `useCommandRegistry()` + `<CommandContributor>` | Type-erased registry like `ToolRegistry.tools` (ADR-0002 pattern). Commands keyed by id; metadata `{ title, when?, icon?, shortcut? }`; `run()` returns a Promise. | Mirrors `ToolCatalog` shape; type-erasure at registry boundary, typed reassertion at the consumer hook. |
| `useKeybinding({ key, command, when? })` | Declarative; composes with command registry. Hook handles `addEventListener` + cleanup. | Headless. No CSS. |
| `useActiveView()` / `<ActiveViewProvider>` | Track "which Panel id is keyboard-focused right now"; consumers gate commands on this. | Composes with existing `Panel` primitive. |
| `useToast()` + `<Toaster region="footer">` | Headless hook + one outlet; `aria-live="polite"` (or `"assertive"` for errors); queueing. | New tokens: `--shell-toast-duration-*`. |
| `useDialog()` + `<Dialog>` | Focus trap, focus restore, escape close, `aria-modal`. Inert outside content via `inert` attribute or `aria-hidden`. | Composes with Phase 2b's keyboard-nav patterns; no portal default (mirrors 2b's inline preference). |
| `useTooltip()` + `<Tooltip>` | `aria-describedby` wiring; hover + focus triggers; reduced-motion respect. | Likely paired with the Icons candidate — `IconButton + Tooltip` is the canonical pattern. |

**Constraints (would apply to any committed phase here):**

- ADR-0002 type-erasure at every registry boundary (Commands, Keybindings).
- No new UI-lib deps (`AGENTS.md:20`). No Radix / Headless UI / React Aria adoption; the BEHAVIORS those libraries provide get implemented from primitives here.
- Tokens for any new visual surface (toast container, dialog backdrop, tooltip).
- Focus management primitives respect existing dockview focus semantics (don't fight the underlying adapter).
- All hooks return controlled/uncontrolled variants where state is exposed (matches `Shell`/`useLocalStorageLayout` precedent).

**Sequencing if promoted:**

1. `useCommandRegistry` first — it's the foundation that `useKeybinding`, command palette UI, context-menu items, and toolbar items all key off.
2. `useKeybinding` second — small, composes with the registry.
3. `useActiveView` third — needed before keybinding `when` clauses get sophisticated.
4. Toast + Dialog + Tooltip can ship independently after (1)–(3), in any order.

A command palette UI is intentionally NOT a primitive here — it's a TOOL (a search modal that reads the registry), built on the primitives above + the existing tool-catalog seam. Consumers ship their own; the library provides the wiring.

**Defer rationale.** Three of these (command registry, keybindings, active-view) become high-leverage the moment a consumer wants keyboard-first UX. Toast/Dialog/Tooltip can wait longer — they're nice-to-have. None block Phase 5 e2e demos. Promote selectively after Phase 5d: pick a single primitive (likely `useCommandRegistry`) for its own roadmap before bundling.

Sources informing this candidate:
- [VS Code Workbench Layer](https://microsoft-vscode-15.mintlify.app/architecture/workbench-layer)
- [VS Code Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout)
- [VS Code UX Guidelines](https://code.visualstudio.com/api/ux-guidelines/overview)
- [React Aria Tooltip + focus management](https://react-aria.adobe.com/)
- [React Aria building accessible UI](https://blog.logrocket.com/building-adaptive-accessible-ui-library-react-aria/)

### Candidate: Authoring + Introspection Tooling (`shell-system-mcp` FastMCP 3 server)

**Status.** Active decision pending. Three options (a/b/c) below; not yet committed.

**Original framing (rejected).** The first version of this section recommended a skill first, deferring an MCP server until consumer pain was felt. User pushed back: "If creating a simple FastMCP 3 server for this skill/repo/build can make a huge difference for speed and build reliability and understanding the codebase and how to use it, [don't defer]." Reasoning the rejection holds:

1. The `fastmcp-3-orchestration-server-developer` skill is loaded in this workspace — build cost is much lower than the original framing assumed.
2. The shell-system public API is stable post-Phase 3 (ADR-0002, token system, `ToolDescriptor` shape are locked). Introspection tools won't churn.
3. The orchestrator's sub-agents could use the MCP server RIGHT NOW for the remaining phases — Phase 5a–5d sub-agents currently solve cross-cutting introspection via Read + grep inside each Executor, which is slow and tokenful.

So: defer-until-pain was the wrong default here. The right question is when to build, not whether.

**Concrete v1 scope (8 tools).**

**Introspection (benefits orchestrator sub-agents during build + consumer authors after ship):**

- `list_public_api()` — reads `src/index.ts` + `docs/public-api.md`, returns structured `{kind: 'component'|'hook'|'factory'|'type', name, jsdoc, location}[]`. Sub-agents call this instead of grepping `src/index.ts`.
- `find_token_usage(token: str)` — finds every `--shell-*` reference across `src/` + `examples/`. Lets Critic CHECK_4 (token discipline) run programmatically.
- `architecture_invariants_check()` — re-implements `tests/architecture-invariants.test.ts` logic as a callable tool. Critic invokes it instead of dispatching a full `pnpm test`.
- `list_context_menu_call_sites()` — parses `usePanelContextMenu()` callers across `src/` + `examples/`. High-value for Phase 5a (story-workspace right-click menus).

**Authoring (benefits consumers post-ship; replaces the originally-planned `shell-system-tool-author` skill):**

- `scaffold_tool_descriptor(id, params_schema, want_context_menu, want_versioned_storage)` — emits the `ToolDescriptor<TParams>` literal + factory call + minimal vitest file, with ADR-0002 type narrowing correct by construction.
- `scaffold_versioned_storage_migrator(from_v, to_v, schema)` — emits the migrator stub with correct error paths (matches Phase 4's contract).
- `validate_tool_descriptor(file_path | source)` — parses a `ToolDescriptor` literal, checks it satisfies the public type contract.
- `validate_layout_json(json_path | json)` — schema-validates a stored layout JSON against the shell-system schema (region keys, sizes, collapsed flags, dock-surface tools record).

**Why this beats the skill-only path:**

- Tools 1–4 *immediately* speed Phase 5a–5d sub-agents. Today they grep + parse manually inside each Executor; with the MCP, one structured call replaces dozens of file reads.
- Tools 5–6 cover the same ground a skill would, but as MCP tools they're invokable from sub-agents *during* the build too (an Executor can scaffold its own boilerplate instead of typing it).
- Tools 7–8 are validators — they make Critic's job programmatic instead of regex-based.

**Cost honest estimate.** A focused build session — your fastmcp-3 skill handles the server scaffold; the tool implementations are mostly TS file parsing (regex-grade, not full AST) plus JSON schema validation. No runtime side effects; all read-only or pure scaffold-emission. Failure modes are "tool returns wrong result," which a Critic-style review catches.

**Constraints that would apply:**

- All introspection tools read-only. No mutating tools in v1.
- Tools return structured JSON, not free-form text (FastMCP 3 default behavior).
- Auth not needed (local-dev only).
- ADR-0002 invariants enforced by `architecture_invariants_check` AND `validate_tool_descriptor` — both must catch the same ADR violations.
- No new runtime deps in the shell-system repo itself; the MCP server lives at `tools/shell-system-mcp/` (or a sibling repo) and reads shell-system as a consumer would.

**Decision options:**

| Option | Trade-off | Build window |
|---|---|---|
| **(a) Pause orchestrator and build MCP NOW.** After current Phase 4, build the MCP, then let Phase 5a–5d *use* it. | Cost: one focused session inside the overnight budget. Reward: Phase 5a–5d sub-agents are faster AND the MCP ships fresh by morning. | Tonight, between Phase 4 and Phase 5a. |
| **(b) Build MCP RIGHT AFTER Phase 5d ships.** Orchestrator runs to completion overnight unchanged; MCP is the first morning task. | Cost: no overnight cost. Reward: tomorrow's first tool-authoring session is unblocked; Phase 5a–5d ship without MCP acceleration. | Tomorrow morning, post-Phase-5d. |
| **(c) Commit to MCP as Phase 6.** No immediate build. Becomes a real roadmap phase after Phase 5d ships. | Cost: zero. Reward: zero acceleration; intent locked in. | Indefinite. |

**Recommendation (mild lean toward (b)).** Minimal overnight risk; the MCP ships fresh in the morning when you're awake to validate it; Phase 5a–5d benefit marginally less but are already well-defined. (a) is a bigger swing if you want maximum acceleration on the remaining phases. (c) is the conservative move, but the original framing was rejected so committing to do it is the more honest position than "maybe someday."

**What to explicitly skip regardless of option chosen:**

- Playwright MCP / Chrome DevTools MCP — sub-agents already drive `pnpm playwright` cleanly; an MCP wrapper would be marginal here.
- GitHub MCP — `gh` CLI via Bash is sufficient.
- Generic React component-library MCPs — they don't fit shell-system's narrow-primitives + no-UI-lib-deps constraints.
- A skill alongside the MCP — once the MCP exposes `scaffold_*` tools, a separate skill is redundant. The MCP is the single source of authoring truth.

**Future v2 candidates (only if v1 patterns warrant):**

- `inspect_running_shell(dev_server_url)` — connects to a dev server's `__SHELL_DEBUG__` hook (would require shipping a tiny debug provider in shell-system) and reads panel state at runtime. Useful but requires runtime cooperation from the library.
- `migrate_layout(from_version, to_version, json)` — runs a versioned-storage migration against a JSON file without booting a browser. Useful for batch migrations across an org's saved layouts.
- `dependency_graph(from_module)` — maps the import graph of the public surface. Useful when planning library breaking changes.
