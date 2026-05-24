# Cosmos World Builder — New Features Inventory

## Context

These are features that need to be **created new** — they do not exist as shell-system primitives or app-level code today. Each is additive — nothing replaces or overwrites existing functionality. All build on top of the existing shell-system primitives, tool registry, and DockSurface infrastructure.

Existing primitives these build on: `Shell`, `Panel`, `DockSurface`, `Toolbar`, `Sheet`, `useMode()`, `useVersionedStorage`, `createToolRegistry`, `defineConfiguration`, `useSavedToolConfigurations`, `AddToolMenu`, `makePanelSpecFromToolPick`, `useCommandRegistry`, `useKeybinding`, `Panel.ContextMenu`.

---

## Feature List

### F1. JSON Recipe Schema + Loader

**What:** A JSON file format that defines a complete workspace layout — shell geometry, theme/style/mode, which tools go where, which tool configurations to use, and a lock level.
**Why:** So workspace layouts are data-driven and portable, not hardcoded in app.tsx. Enables saving to DB later without code changes.
**Builds on:** `SerializedShellLayout`, `useVersionedStorage`, `createToolRegistry`
**New code:** Schema definition (TypeScript types + JSON Schema), loader function (JSON → resolved layout), tool ID → component resolver.

### F2. Recipe Lock Levels (Three Layout Tiers)

**What:** Each recipe has a `lockLevel` field:

- `locked` — fully preconfigured, user cannot change anything
- `semi` — preconfigured but panels can be resized, reordered, collapsed
- `open` — blank canvas, user customizes everything
  **Why:** Enables curated experiences (locked templates for beginners) alongside power-user customization.
  **Builds on:** Recipe schema (F1), `Shell.modes` / `useMode()`
  **New code:** Lock level enforcement logic that gates resize/add/remove/rearrange based on the active recipe's tier.

### F3. Empty Panel Dropzone UX — **GROUNDWORK LAID**

**What:** Desktop-first empty slot pattern — dashed border, centered dim icon, hover-to-activate, click anywhere to configure. Per the Gemini desktop-first writeup.
**Why:** Clean visual language for unconfigured panels. Replaces the current "nothing there" empty state.
**Builds on:** `DockSurface`, CSS
**New code:** An `EmptyPanelSlot` component with hover states, click handler that opens the tool picker. CSS for dashed-border + icon states.
**Progress:** `KanbanBoard.EmptyState` and `DropIndicator` (dashed-border drop target) establish the visual pattern. Full panel-level dropzone not yet wired.

### F4. Edit Mode Toggle (Consumer/Creator Mode)

**What:** A global toggle in the top toolbar that switches between locked "View" mode (clean, no config controls visible) and "Edit" mode (shows grab handles, delete buttons, empty dropzones, add-tool targets).
**Why:** Prevents accidental misclicks on interactive panels. Desktop best practice per Linear/Vercel/Retool.
**Builds on:** `Shell.modes`, `useMode()`, `Toolbar`
**New code:** Two mode configs (view + edit), a toolbar toggle button, conditional rendering of edit affordances throughout panels.

### F5. Workspace Collections (Save/Load/Switch)

**What:** Users can name and save their current layout as a "workspace," see a list of saved workspaces, and switch between them. Auto-saves on close so nothing is lost.
**Why:** Users build custom arrangements and expect them to persist and be recallable.
**Builds on:** `useVersionedStorage` (auto-save already works), recipe schema (F1)
**New code:** A workspace manager UI (list, name, switch, delete), storage of multiple named `SerializedShellLayout` snapshots.

### F6. Drag-to-Add from Tool Palette — **PRIMITIVES READY**

**What:** Instead of (or in addition to) clicking a tool in `AddToolMenu`, user can drag a tool widget from a palette panel and drop it onto an empty panel dropzone.
**Why:** More intuitive for desktop power users. Matches Figma/Retool/dashboard-builder patterns.
**Builds on:** `AddToolMenu`, `makePanelSpecFromToolPick`, `DockSurface`, empty dropzone (F3)
**New code:** ~~`dnd-kit` integration~~ `@atlaskit/pragmatic-drag-and-drop` integration at app level, drag source wrapper for palette items, drop target wrapper for empty slots.
**Progress:** `useDragSource` and `useDropSlot` hooks in `@cosmos/drop-slot` provide the typed DnD primitives. PDND chosen over dnd-kit (validated, no Dockview conflict). Wiring to tool palette not yet done.

### F7. Right Flyout Settings Panel

**What:** Clicking on an entity (character, tool config, etc.) opens a right-side drawer/sheet showing settings for that item. Pushes or overlays content — not a modal.
**Why:** Desktop best practice — keeps spatial context visible while editing properties.
**Builds on:** `Sheet` primitive (needs to be committed to monorepo first) or `Shell.Right` region
**New code:** Settings panel component, entity-specific settings forms, open/close wiring.
**Prerequisite:** Commit the `sheet` primitive from the original repo's working tree into `libs/ui/shell-system/src/sheet/`.

### F8. Entity Model (Characters, Scenes, etc.)

**What:** Domain types and a shared state context for story entities — characters, scenes, locations, arcs. All tools read from and write to this shared model.
**Why:** Cross-panel features (drag character into scene) require a shared data layer.
**Builds on:** React context, `useVersionedStorage` for persistence
**New code:** `libs/domain/story-entities/` — TypeScript types, context provider, CRUD operations. JSON-backed initially, DB-backed later.

### F9. Cross-Panel Drag-and-Drop — **PRIMITIVES READY**

**What:** Drag entity chips (character avatars, scene cards) from one panel and drop them into designated drop zones in other panels. Example: drag a character avatar from a Characters panel into a Scene panel's character slot.
**Why:** Core interaction for the story creation workflow.
**Builds on:** ~~`dnd-kit`~~ `@atlaskit/pragmatic-drag-and-drop` (F6), entity model (F8), DockSurface panels
**New code:** PDND operates via HTML5 DnD at document level — no context provider needed. `useDragSource`/`useDropSlot` from `@cosmos/drop-slot` handle typed accept/reject/cardinality. DockSurface integration validated (Slice 3C composition story).
**Progress:** Typed drop-slot primitives shipped. Composition stories prove scene/character/location entity drops work across kanban cards. App-level cross-panel wiring not yet done (needs entity model F8).

### F11. Workspace Launcher (Hidden Slide-Out Switcher)

**What:** A thin invisible hotspot (left edge or small trigger icon) that reveals a slide-out panel on hover. Shows categorized workspace cards (brainstorm, chapter 3, character design, etc.) with light categorization. Click loads the workspace and the launcher auto-hides when the mouse leaves.
**Why:** Workspaces take over the full dashboard — you need a way to switch between them without dedicating permanent screen space to a switcher. A command palette requires discovery; a visible sidebar wastes real estate. The hover-reveal pattern (like macOS Dock auto-hide) is the desktop-first sweet spot.
**Builds on:** `Sheet` or custom slide-out, workspace collections (F5), recipe schema (F1)
**New code:** Hover-trigger hotspot component, slide-out panel with workspace cards grid, category filtering, transition animations, click-to-load handler that swaps the active recipe.

### F10. Right-Click Context Menu Accelerators

**What:** Right-clicking a populated panel shows a context menu with quick actions: Configure, Duplicate, Clear Slot, Change Tool. Right-clicking an entity chip shows entity-specific actions.
**Why:** Desktop power-user accelerators. Secondary to click/drag paths but expected by pro users.
**Builds on:** `Panel.ContextMenu`, `usePanelContextMenu()`
**New code:** Menu item definitions per panel type, entity-specific menu items, handlers that dispatch to existing operations.
**Architecture note (2026 best practice):** F10 and F12 (command palette) MUST share the same `useCommandRegistry` backing store. Context menu actions and palette actions are the same commands — context menus are a spatial shortcut, the palette is a searchable shortcut. Do not implement as independent systems.

### F14. Sidebar Minimize (Icon-Only Rail Mode)

**What:** Shell sidebar regions (left, right) support a third state beyond expanded/collapsed: **minimized** — a narrow icon-only rail (e.g. 48px) that shows tool icons without labels. Drag-resize below a configurable threshold snaps to minimized; drag above it expands. A toggle button or double-click on the rail also switches between states. Smooth CSS transitions between all three states.
**Why:** Desktop-first sidebar pattern (VS Code, JetBrains, Linear). Users want to reclaim horizontal space without fully losing navigation context. Icon-only rails keep the sidebar discoverable while maximizing the center workspace.
**Builds on:** `Shell` regions (sizes + collapsed), `useSplitter()` for drag resize, `useDisclosure` for state
**New code:**

- A `minimized` state on Shell regions (tri-state: expanded / minimized / collapsed)
- Snap-to-threshold logic in the Shell resize handler (drag below threshold → snap to rail width)
- Icon-only rendering mode for sidebar content (toolbar items show icons only, labels hidden)
- CSS transitions for width changes
- Optional: double-click on splitter handle to toggle expanded ↔ minimized
  **Scope note:** This touches the Shell core primitive — needs careful design to not break the existing collapsed API. Could be implemented as a consumer-level wrapper initially (intercept `onSizesChange`, snap to rail width) before promoting to core.

### F15. Panel Z-Index Control (Seam Only)

**What:** The ability to set stacking order for floating panels and overlapping UI elements — controlling which panels render in front of others. Initially just a seam: a `zIndex` or `layer` option on floating panel specs and a CSS custom property (`--shell-panel-z`) that consumers can set.
**Why:** When multiple floating panels exist (F13), or when flyouts/sheets overlap dock content, users need control over which panel stays on top. Without this, z-index fights emerge as the UI gets more complex.
**Builds on:** Floating panels (F13), `DockSurface`, CSS layering
**New code (seam only):**

- A `zIndex` field on `AddDockPanelOptions` / floating group options (passed through to dockview)
- A `--shell-panel-z` CSS custom property on panel containers for consumer override
- Document the z-index scale (e.g. dock panels: 1–99, floating panels: 100–199, sheets/dialogs: 200+)
  **Scope note:** Seam only for now — expose the knob and document the layering scale. Full UI for reordering (bring-to-front, send-to-back) is future work.

### F12. Command Palette

**What:** A searchable overlay (Cmd+Shift+P or Cmd+K) that lists all registered commands with fuzzy search. Type to filter, Enter to execute. Shows keybinding hints next to each command.
**Why:** Power-user accelerator and discoverability tool. Every command registered via `useCommandRegistry` automatically appears — toggle bottom panel, switch workspace, float a panel, enter edit mode, etc.
**Builds on:** `useCommandRegistry` (commands already registered by other features), `useKeybinding`
**New code:** Palette overlay component (input + filtered list + keyboard navigation), a `command-palette.open` command + keybinding to invoke it.

### F13. Floating Panels

**What:** Panels that detach from the dock grid and hover as repositionable windows above the layout. Can be opened from the command palette, dragged to reposition, resized, and re-docked.
**Why:** Some panels (character inspector, quick reference, chat) are useful as persistent floating companions without consuming grid space.
**Builds on:** `DockviewApi.addFloatingGroup()` — already available via `onReady` escape hatch. Dockview handles drag-to-reposition and resize natively.
**New code:** Commands to float/unfloat specific panels, persist floating panel positions in layout serialization, optional: a "float this panel" action in panel header or context menu.
**Seam status:** The seam exists — `dockApi.addFloatingGroup()` works today. This feature is command + UI wiring, not new infrastructure.
**Future extension:** See F23 — dockview v6 also supports `addPopoutGroup()` for popping panels into separate OS-level browser windows (multi-monitor support).

### F16. Tool Panel Size Constraints (Seam)

**What:** Tools can declare minimum panel dimensions (`minWidth`, `minHeight`) on their `ToolDescriptor`. If a panel is too small, the tool either refuses to mount (showing a "resize to use" message) or switches to a compact layout variant. Enables tools to specify layout breakpoints for responsive rendering within their panel.
**Why:** Complex tools (node graph, timeline, scene editor) look broken in tiny panels. Size constraints prevent bad UX without requiring every tool to handle every size gracefully.
**Builds on:** `ToolDescriptor` / `defineTool()`, `DockSurface` panel dimensions
**New code (seam only):**

- `minWidth` / `minHeight` optional fields on `ToolDescriptor`
- `layoutVariant?: 'compact' | 'full'` prop passed to tool components based on available panel size
- A `ResizeObserver`-based hook that measures the panel container and resolves the variant
- Fallback "too small" placeholder component

### F17. IDE-Style Menu Bar (Seam)

**What:** A traditional top menu bar (File, Edit, View, Help) like VS Code, with dropdown menus for actions. Opens via click or keyboard (Alt+F).
**Why:** Familiar desktop pattern for discoverability. Complements the command palette (F12) — menus are browseable, palette is searchable.
**Builds on:** `Toolbar`, `Shell.Top`, `useCommandRegistry`
**New code (seam only):**

- A `MenuBar` component shape that renders in `Shell.Top` above or replacing the current `Toolbar`
- Menu items resolve to registered commands (same command IDs as palette and keybindings)
- Dropdown rendering (positioned below menu item, keyboard navigable)
- No implementation yet — just the component contract and where it mounts

### F18. Toolbar Panel Dual Shape (Icon Rail ↔ Expanded Sidebar)

**What:** The left toolbar/sidebar supports two distinct shapes — a narrow icon-only rail (like ChatGPT's collapsed sidebar, ~60px) and an expanded sidebar with labels + content lists (like ChatGPT's open sidebar, ~300px). Transition between them via click on a toggle or drag-to-resize with snap threshold. This is the ChatGPT sidebar pattern from the screenshots.
**Why:** The icon rail maximizes workspace; the expanded sidebar provides navigation context (project tree, recent items, workspace list). Users switch frequently.
**Builds on:** F14 (sidebar minimize), `Shell.Left`, `useSplitter()`
**New code:** This is F14's implementation detail — the two shapes shown in the screenshots ARE the minimized (icon rail) and expanded states. F14 covers this. Adding this as a cross-reference to clarify the visual target matches those ChatGPT screenshots exactly.
**Note:** F14 and F18 are the same feature. F18 clarifies the visual target.

### F19. Shell Layer Composition (Seam)

**What:** The ability for entirely different Shell instances or layout layers to coexist — e.g., a primary workspace Shell with a secondary overlay Shell for a different context (admin panel, onboarding flow, picture-in-picture workspace). One Shell can be layered above another without replacing it.
**Why:** Future extensibility — multi-context applications where a user might have a workspace open AND a settings/admin surface overlaid, or a "preview" shell floating above the editor shell.
**Builds on:** `Shell` component, CSS stacking context, F15 (z-index control)
**New code (seam only):**

- A `ShellLayer` wrapper component that manages a z-index layer for an independent Shell instance
- A `useShellLayer()` hook that lets consumers mount/unmount layers
- Document the layering model: primary shell (z: 0), overlay shells (z: 300+), modals (z: 500+)
- No implementation yet — just the component contract and the CSS layering doc

### F20. Panel Render Mode (Seam)

**What:** Tools can declare a `renderMode` on their `ToolDescriptor`:

- `interactive` — full React rendering, event handlers, state updates (default, current behavior)
- `static` — renders once, no re-renders on state changes, no event handlers. Lightweight — good for reference panels, documentation, static previews
- `reactive` — renders once but subscribes to a data slice, re-renders only when that slice changes. No user interaction, but reflects live data (word counts, entity lists, status indicators)
  **Why:** A workspace with 8+ panels can bog down if every panel re-renders on every state change. Letting tools declare their render budget means the host can optimize — skip reconciliation on static panels, batch updates on reactive ones, and reserve full React overhead only for interactive panels.
  **Builds on:** `ToolDescriptor` / `defineTool()`, `DockSurface` panel rendering
  **New code (seam only):**
- `renderMode?: 'interactive' | 'static' | 'reactive'` field on `ToolDescriptor`
- For `static`: wrap in `React.memo` with a `() => false` comparator (never re-render)
- For `reactive`: wrap in a selector-based memo that only re-renders when a declared data key changes
- `ToolHost` / `DockSurface` panel renderer checks the mode and applies the appropriate wrapper
- Future: `static` panels could SSR or snapshot to canvas for zero-cost rendering

### F21. State Management — Zustand from Day One

**What:** Install Zustand as the primary state manager for layout, workspace, and cross-panel state. Wrap it in a thin `StoreAdapter<T>` interface so tools never couple to Zustand directly. React Context remains for genuinely static config (theme, locale, feature flags) — but NOT for any state that updates during user interaction.
**Why:** React Context re-renders entire subtrees on every update — fatal for a panel-heavy IDE app. Zustand is 3KB, selector-based (pairs perfectly with F20's `reactive` render mode), and the 2026 community standard. The adapter seam allows adding Jotai later for derived/computed state without touching tool code.
**Builds on:** `useVersionedStorage`, entity model (F8)
**New code:**

- Install `zustand` as a workspace dependency
- A `StoreAdapter<T>` interface: `{ get(): T, set(updater): void, subscribe(selector, callback): unsubscribe }`
- Zustand store for workspace/layout state (replaces Context for layout)
- Tool descriptors can declare `storeKey?: string` to bind to a named store slice
- `useVersionedStorage` continues to handle persistence — Zustand handles runtime state, versioned storage handles serialization

### F22. Workspace Spaces (Parallel Workspaces within a Category) (Seam)

**What:** Users can create multiple parallel workspaces within the same category — e.g., three different "brainstorming" workspaces running side by side. Switching between them uses a macOS Mission Control-style hover-reveal: a top-edge hotspot reveals thumbnail previews of all workspaces in that category, swipe/click to switch, the strip vanishes when the mouse leaves.
**Why:** Creative work isn't linear — writers brainstorm multiple directions simultaneously. Parallel workspaces let them maintain separate contexts (different character explorations, alternate plot branches) without destroying one to see another.
**Builds on:** Workspace collections (F5), workspace launcher (F11), recipe schema (F1)
**New code (seam only):**

- A `workspaceGroup?: string` field on saved workspace recipes (categories: "brainstorming", "chapter-3", etc.)
- A `WorkspaceStrip` component contract — horizontal thumbnail strip revealed on hover, positioned at top edge
- A `useWorkspaceSpaces(group)` hook that returns all workspaces in a category
- Transition animation contract (slide/fade between workspace states)
- No implementation yet — just the data model fields and component contracts

### F23. Dockview Popout Windows (Seam)

**What:** Panels can be popped out into separate browser windows — not just floating overlays within the app, but actual independent OS-level windows. Dockview v6 natively supports this via `addPopoutGroup()`.
**Why:** Power users with multiple monitors want to drag a reference panel to their second screen while keeping the editor on the primary. This is a significant differentiator over web-only tools.
**Builds on:** F13 (floating panels), `DockviewApi.addPopoutGroup()`
**New code (seam only):**

- A `popout` option on panel context menus and command palette (F10/F12)
- Document the dockview popout API surface and its constraints (same-origin, shared state via BroadcastChannel or SharedWorker)
- A `popout?: boolean` field on `DockPanelSpec` for recipe-driven popout panels
- No implementation yet — just the option fields and the doc

### F24. Sovereign Widget Primitive (Seam)

**What:** A special panel/tool type that can override shell conventions and run its own rendering pipeline — including WebGL/Three.js, custom event handling, its own animation loop, or entirely non-React rendering. Lives alongside standard shell primitives as a first-class citizen: appears in the tool registry, participates in the command system, can communicate with other panels via the shared store, but renders via its own rules.
**Why:** Some widgets are fundamentally different from DOM-based panels — a 3D Pomodoro timer, a WebGL world map, a canvas-based timeline, a game-engine preview. These need to opt out of React's reconciliation entirely while still being addressable by the shell system (commands, context menus, drag-and-drop, z-index, floating, persistence).
**Builds on:** `ToolDescriptor` / `defineTool()`, `DockSurface`, F20 (render modes), F15 (z-index)
**New code (seam only):**

- A `sovereign?: boolean` field on `ToolDescriptor` — marks the tool as self-rendering
- When `sovereign: true`, `ToolHost` / `DockSurface` renders a bare container `<div>` with a `ref` and passes it to the tool's `mount(container: HTMLElement)` lifecycle method instead of rendering a React component
- Lifecycle contract: `mount(el)`, `unmount()`, `resize(width, height)`, `message(type, payload)` — the tool manages its own rendering inside the container
- The tool still registers commands, context menu items, and store subscriptions through the standard APIs — only rendering is sovereign
- First-class in the registry: appears in `AddToolMenu`, can be dragged (F6), can float (F13), can popout (F23), can have size constraints (F16), can declare render mode as `interactive` (F20)
- **Example future implementations:** Three.js scene viewer, Canvas-based timeline, WebGL world map, Pixi.js particle effects, embedded game preview

---

## Dependency Order

```
F21 (Zustand) ──→ F1 (recipe schema) ──→ F2 (lock levels) ──→ F4 (edit mode)
                        │                                          │
                        └──→ F5 (workspace collections) ──→ F22 (parallel spaces)
                                     │
                                     └──→ F11 (workspace launcher)
                                                   │
F3 (empty dropzone) ──→ F6 (drag-to-add) ─────────┘
                              │
F8 (entity model) ──→ F9 (cross-panel DnD)
                              │
F7 (right flyout) ────────────┘
                              │
F10 + F12 (shared command registry) ──┘
                              │
F13 (floating) ──→ F23 (popout windows)
                              │
F15 (z-index) ──→ F24 (sovereign widgets)
```

## Suggested Phase Sequence

### Implementation Phases (build these)

| Phase | Feature                                    | Type                                     |
| ----- | ------------------------------------------ | ---------------------------------------- |
| 0     | F21 — Zustand + StoreAdapter               | Foundation (install + adapter interface) |
| 1     | F1 — JSON recipe schema + loader           | Core infrastructure                      |
| 2     | F2 — Recipe lock levels                    | Core infrastructure                      |
| 3     | F3 — Empty panel dropzone UX               | UI primitive (consumer-level)            |
| 4     | F4 — Edit mode toggle                      | UI pattern (Shell.modes)                 |
| 5     | F5 — Workspace collections                 | Feature (save/load/switch)               |
| 5b    | F11 — Workspace launcher (hover slide-out) | UI (launcher for F5)                     |
| 6     | F7 — Right flyout settings panel           | UI primitive (commit Sheet + wire)       |
| 7     | F6 — Drag-to-add from palette              | Interaction (PDND — primitives shipped)  |
| 8     | F8 — Entity model                          | Domain layer                             |
| 9     | F9 — Cross-panel drag-and-drop             | Interaction (PDND — primitives shipped)  |
| 10    | F10 — Right-click accelerators             | Polish (shares registry with F12)        |
| 11    | F12 — Command palette                      | UI (shares registry with F10)            |
| 12    | F13 — Floating panels                      | Interaction (dockview floating groups)   |
| 13    | F14 — Sidebar minimize (icon-only rail)    | UI primitive (Shell enhancement)         |

### Seam Phases (define contracts, no implementation)

Seams should be laid down during or immediately after the phase they depend on. Each seam defines a TypeScript interface, ToolDescriptor field, CSS custom property, or component contract — but no runtime implementation.

| Seam | Feature                           | Lay down during                       | How to use it later                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---- | --------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1   | F15 — Panel z-index control       | After Phase 12 (floating panels)      | Add `zIndex` field to floating panel options. Define `--shell-panel-z` CSS property. Document scale: dock 1–99, float 100–199, sheets 200+, sovereign 300+. When F24 lands, sovereign widgets use the 300+ range.                                                                                                                                                                                                       |
| S2   | F16 — Tool panel size constraints | After Phase 3 (empty dropzone)        | Add `minWidth`/`minHeight` to `ToolDescriptor`. Add `layoutVariant?: 'compact' \| 'full'` prop. When tools are built, they declare constraints and the dropzone refuses undersized panels.                                                                                                                                                                                                                              |
| S3   | F17 — IDE-style menu bar          | After Phase 11 (command palette)      | Define `MenuBar` component contract in Shell.Top. Menu items resolve to command IDs from `useCommandRegistry`. When implemented, menus and palette share the exact same command set.                                                                                                                                                                                                                                    |
| S4   | F19 — Shell layer composition     | After Phase 12 (floating panels)      | Define `ShellLayer` wrapper + `useShellLayer()` hook. Document z-layer model: primary shell z:0, overlay shells z:300+, modals z:500+. When multi-context UIs arrive, mount independent Shell instances in named layers.                                                                                                                                                                                                |
| S5   | F20 — Panel render mode           | After Phase 0 (Zustand)               | Add `renderMode?: 'interactive' \| 'static' \| 'reactive'` to `ToolDescriptor`. Document how each maps to React primitives: static → `React.memo(() => false)`, reactive → Zustand selector subscription, interactive → normal. When performance tuning starts, ToolHost applies the wrappers.                                                                                                                          |
| S6   | F22 — Workspace spaces (parallel) | After Phase 5 (workspace collections) | Add `workspaceGroup?: string` to saved recipe schema. Define `WorkspaceStrip` component contract (hover-reveal thumbnail strip at top edge). Define `useWorkspaceSpaces(group)` hook. When implemented, users see Mission Control-style switching within categories.                                                                                                                                                    |
| S7   | F23 — Dockview popout windows     | After Phase 12 (floating panels)      | Add `popout?: boolean` to `DockPanelSpec`. Document dockview `addPopoutGroup()` API surface and constraints (same-origin, cross-window state sync via BroadcastChannel). When implemented, panels can be dragged to separate OS windows.                                                                                                                                                                                |
| S8   | F24 — Sovereign widget primitive  | After S1 (z-index) + S5 (render mode) | Add `sovereign?: boolean` to `ToolDescriptor`. Define lifecycle contract: `mount(el)`, `unmount()`, `resize(w,h)`, `message(type, payload)`. When `sovereign: true`, ToolHost renders a bare `<div ref>` and calls `mount()` instead of React rendering. Tool still registers commands, context menus, store keys — only rendering is self-managed. First implementations: Three.js viewer, Canvas timeline, WebGL map. |

| S9 | F25 — Motion/transition token system (seam) | After Phase 0 (Zustand) | Extend `foundation.css` with full motion scale (see F25 description). |
| S10 | F26 — Popover primitive (seam) | After Phase 6 (right flyout) | Define `usePopover` hook + `<Popover>` outlet. Click-triggered, anchored, non-modal — sits between Dialog (modal) and Tooltip (hover). Compose from `useDisclosure` + `computePosition` (lifted from Tooltip) + outside-click dismiss. Shell-system docs already identify this as open question #8: "When to promote Popover to a primitive." Trigger: when two real consumers need anchored click-menus (Character Database filter dropdowns, Beat Board per-card actions, World Bible cross-link previews). |
| S11 | F27 — Scroll-reactive Shell.Top (seam) | After Phase 4 (edit mode) | Define `useScrollTrigger({ threshold?, target? })` hook. Returns `{ triggered: boolean }` based on scroll position. Compose with Shell.Top: hide-on-scroll-down (maximize content), elevate-on-scroll (add shadow when not at top), scroll-back-to-top FAB. Seam: the hook contract + a `scrollBehavior?: 'fixed' \| 'hide' \| 'elevate'` prop on Shell.Top. |
| S12 | F28 — Transition components (seam) | After S9 (motion tokens) | Define wrapper components that compose with `useDisclosure` / `Reveal`: `<Collapse>` (expand from edge), `<Fade>` (opacity), `<Slide>` (enter from screen edge), `<Grow>` (scale + fade), `<Zoom>` (scale from center). Each takes `in: boolean` + uses F25 motion tokens for timing. Compose with existing `Reveal.mountPolicy` — Reveal handles DOM mount/unmount, transition wrapper handles the animation. |
| S13 | F29 — Headless Tree primitive (seam) | After Phase 7 (drag-to-add) | Define `useTree({ items, expanded?, onExpandedChange?, selected?, onSelectedChange? })` headless hook + `<TreeItem>` outlet. Follows shell-system's hook+outlet pattern (like useDialog+Dialog). Supports: controlled/uncontrolled expansion, single/multi selection, keyboard navigation (arrow keys), virtualization via @tanstack/virtual. Shell-system docs identify this as open question #9. Trigger: when 3+ views re-implement the same tree with expand/keyboard/drag. |
| S14 | F30 — Third-party widget adapter (seam) | After S8 (sovereign widgets) | Define a `<WidgetBridge>` contract that guarantees external React libraries (MUI DataGrid, MUI Chat, shadcn components, any React library) can render inside shell-system panels without z-index conflicts, focus-trap interference, or portal collisions. Seam: a CSS containment rule on panel containers (`contain: layout style`), a `portalContainer` prop on Panel.Body for libraries that need portal targets, and documented z-index ranges that third-party libraries should respect. Ensures MUI/shadcn/etc can be grafted onto shell-system later. | Extend `foundation.css` with a full motion scale: `--shell-dur-instant` (0s), `--shell-dur-fast` (exists: 0.12s), `--shell-dur-med` (exists: 0.18s), `--shell-dur-slow` (0.3s), `--shell-dur-enter` (0.25s), `--shell-dur-exit` (0.15s — exits should be faster than enters). Add `--shell-ease-enter`, `--shell-ease-exit`, `--shell-ease-spring` curves. Add a `prefers-reduced-motion` media query that collapses all durations to 0s. Add per-primitive motion tokens where needed: `--shell-sidebar-dur`, `--shell-toast-enter-dur`, `--shell-dialog-dur`, `--shell-sheet-dur`. Consumers and recipes can override any token. When `motion/react` (Framer Motion) is used for spring animations in tools, the token durations serve as CSS fallbacks and as the contract for non-Framer primitives. Style Dictionary source tokens in `tokens/foundation.json` should be extended to generate these. |

### Feature cross-reference: F18 (toolbar dual shape) is covered by F14 (icon rail ↔ expanded sidebar).

## Revisit Note

This inventory is a capture of all desired features and seams as of 2026-05-21. Before starting implementation, revisit the full list to:

- Re-evaluate build order based on what the V1 app actually needs first
- Decide which seams should be promoted to core shell-system primitives vs staying as consumer-level patterns
- Identify any features that should be combined, deferred, or dropped based on real usage
- Validate that the dependency order still holds after any reordering
- Consider whether any seams should be implemented earlier if they unblock multiple downstream features

The phase sequence above is a suggested starting point, not a committed plan.

---

## MUI/External Library Compatibility Note

The following MUI patterns are **not** shell-system concerns but are valid as tool-catalog consumers (registered via `defineTool()` and hosted in DockSurface panels): MUI X Data Grid, MUI X Chat, textarea-autosize, and any form-control library. The F30 (Widget Bridge) seam ensures these can be grafted on without z-index/focus/portal conflicts.

Patterns already covered internally: Portal (Dialog/Tooltip/Toaster use portaling), Popper engine (Tooltip's `computePosition`), Application Shell layout (Shell 6-region container subsumes all shadcnblocks shell patterns), NoSsr (shell-system is client-only; SSR deferral is a framework concern).

Workspace tab switching (as an alternative to F22's Mission Control-style strip) is already possible via DockSurface's native tab groups — can be offered as a simpler variant of F22 with no new code.

## Character workspace / dashboard views

The creator-ui dashboard (Aetheria) maps to existing shell-system primitives — it does NOT require new panel primitives:

- **Left nav rail** → `Shell.Left` at icon-only width (F14)
- **Main scrollable content area** → `Shell.Center` with `overflow-y: auto`
- **Card grid layout** → `SplitSurface` (resizable) or CSS Grid inside a tool component (static)
- **Stat cards, progress bars, hero banner** → Standard React components rendered inside `Shell.Center`
- **"Continue Building" button** → Loads a different workspace recipe (F1), switching Shell modes (F4)
- **Quick action buttons** → Trigger workspace recipe loads or open specific tools

The dashboard IS a workspace recipe — it's the "home" mode. The card grid is built with the **DashboardGrid** composition pattern (Pattern 2 in shell-system docs) using `SplitSurface` + `ConfigurableSlot`. When the user clicks "Continue Building," Shell swaps to IDE mode with DockSurface. The `Shell.modes` system handles this transition.

The visual design (sculpted cards, gold/abyss color scheme, motion animations) is a theming concern — either a custom shell-system theme/style or Tailwind utilities on top of the token system.

## What is NOT on this list (already works)

- Bottom panel with Cmd+J toggle (separate plan, ready to implement)
- Tool registry + tool configurations (`defineConfiguration`)
- Auto-save layout on close (`useLocalStorageLayout`)
- Panel context menus (primitive exists, just needs menu items)
- Tool picker UI (`AddToolMenu`)
- Dock panel add/replace (`addDockPanel`, `replaceDockPanel`)
- Keyboard shortcut system (`useKeybinding` + `useCommandRegistry`)
- Theme/style/mode switching (Shell appearance axes)
- Layout persistence with versioned migration (`useVersionedStorage`)
