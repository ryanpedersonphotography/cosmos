# shell-system — architecture & integration guide

**Audience:** Future AI agents / LLMs / engineers integrating shell-system into a new codebase.

This document is the contract for plugging shell-system into a new system. It is intentionally explicit about file paths, seams, and integration patterns so that an automated agent can pattern-match without re-deriving the architecture from source.

## 1. What shell-system is

A React component library for IDE-style application shells. Six primitive components compose a window into a workspace:

| Primitive | Purpose | Notable seams |
|---|---|---|
| `Shell` | Six-region CSS-grid scaffold (`top`, `left`, `center`, `right`, `bottom`, `footer`); regions render semantic HTML5 landmarks (see §3.6) | controlled `sizes`/`collapsed`, modes, `useMode()` |
| `Panel` | Header + body container; `tone` variants | `tone` prop, `asChild` on `PanelAction` |
| `Toolbar` | Horizontal/vertical menu bar | `tone`, `size`, `orientation`; `asChild` on `Toolbar.Item` |
| `Splitter` | Single resizable divider | controlled `position`/`onPositionChange`; `asChild` on `SplitterHandle` |
| `SplitSurface` | N-pane resizable group (wraps `react-resizable-panels`) | controlled-seed `layout`, settle-time `onLayoutChange` |
| `DockSurface` | Tabbed/dockable area (wraps `dockview-react`) | controlled `layout`, structural-dedup echo prevention |

Plus three orthogonal seam systems:

- **Tool catalog** (`createToolRegistry`, `ToolHost`, `AddToolMenu`, `composeRegistries`, `defineTool`, `defineConfiguration`, `useSavedToolConfigurations`) — registry of tools + named configurations consumers can pick from.
- **Modes** (`Shell.modes`, `useMode()`) — named layout presets with lifecycle hooks and action registry.
- **Persistence** (`useLocalStorageLayout`, `useVersionedStorage`, `SerializedShellLayout`) — opt-in localStorage adapters; consumers can swap any storage backend. `useVersionedStorage` is the schema-versioned primitive — every persisted shape carries `version` from day one and migrates safely on shape changes. `useLocalStorageLayout` is the convenience adapter for `SerializedShellLayout` and is built on top of it.

## 2. Public API map (single source of truth: `src/index.ts`)

```
shell-system
├── Components
│   ├── Shell / Shell.{Top,Left,Center,Right,Bottom,Footer}
│   ├── Panel / Panel.Header / Panel.Body / Panel.ContextMenu / Panel.ContextMenu.Default / PanelAction
│   ├── Toolbar / Toolbar.{Item,Spacer,Divider,Label}
│   ├── Splitter / Splitter.Handle
│   ├── SplitSurface / SplitSurface.Pane
│   ├── DockSurface
│   ├── Icons — ChevronDown / ChevronRight / Close / DragHandle / Folder / Gear / Info / Kebab / Play / Plus / Refresh (inline-SVG primitives drawn against a 16-unit viewBox; sized via `--shell-icon-size` (fallback `--shell-space-16`); `currentColor`-driven fill/stroke; default `aria-hidden="true"`)
│   ├── ToolHost
│   └── AddToolMenu
├── Hooks
│   ├── useShell()
│   ├── useMode()
│   ├── useSplitter()
│   ├── useLocalStorageLayout()
│   ├── useVersionedStorage()
│   ├── useSavedToolConfigurations()
│   ├── usePanelContextMenu() — tool-runtime hook contributing items to the enclosing `<Panel.ContextMenu>` (Phase 2a)
│   └── (react-resizable-panels passthroughs) useDefaultLayout / useGroupRef / usePanelRef / …
├── Factories
│   ├── createToolRegistry(catalog)
│   ├── composeRegistries(...registries)
│   ├── defineTool<TParams>(descriptor)
│   └── defineConfiguration<TParams>(config)
├── Types
│   ├── ShellProps / ShellSizes / ShellCollapsed / ShellRegion / UseShellResult / UseModeResult
│   ├── PanelProps / PanelTone / PanelHeaderProps / PanelBodyProps / PanelActionProps
│   ├── PanelContextMenuProps / PanelContextMenuState / PanelContextMenuStatus (Phase 2a render-prop contract for `<Panel.ContextMenu>`)
│   ├── PanelContextMenuDefaultProps (Phase 2b default-renderer props — starter ergonomics, not a public contract)
│   ├── ToolbarProps / ToolbarTone / ToolbarSize / ToolbarOrientation / ToolbarItemProps / ToolbarLabelProps
│   ├── SplitterProps / SplitterHandleProps / SplitterAxis / UseSplitterOptions / UseSplitterResult
│   ├── SplitSurfaceProps / SplitSurfacePaneProps / SplitSurfaceOrientation / Layout / LayoutStorage
│   ├── DockSurfaceProps / DockTool / DockPanelSpec / DockPanelDirection
│   ├── AddDockPanelOptions / ReplaceDockPanelSpec / ReplaceDockPanelOptions (imperative helpers)
│   ├── DockviewApi / DockviewReadyEvent / IDockviewPanelProps (passthroughs)
│   ├── ModeConfig / SerializedShellLayout / SerializedDockLayout
│   ├── VersionedStorageOptions / VersionedStorageUpdater (Phase 4 — schema-versioned persistence primitive)
│   ├── ToolCatalog / ToolDescriptor / ToolConfiguration / ToolRegistry
│   ├── ContextMenuCtx / ContextMenuItem (Phase 1 type seam on ToolDescriptor.contextMenu — runtime in Phase 2a)
│   ├── ToolHostProps / AddToolMenuProps / ToolPick
│   ├── SavedConfigurationsStorage / UseSavedToolConfigurationsOptions / UseSavedToolConfigurationsResult
│   ├── IconProps (Icons Phase 1.1 — `Omit<SVGAttributes<SVGSVGElement>, 'children'>` shared by every icon primitive)
└── CSS entry points (peer imports in the consumer; minimum = foundation + one theme×mode + one style + components)
    ├── shell-system/foundation.css                (raw design scales at :root — required)
    ├── shell-system/themes/default-dark.css       (.shell-theme-default.shell-mode-dark — color channels + *-color aliases)
    ├── shell-system/themes/default-light.css      (.shell-theme-default.shell-mode-light)
    ├── shell-system/themes/ocean-dark.css         (.shell-theme-ocean.shell-mode-dark)
    ├── shell-system/themes/ocean-light.css        (.shell-theme-ocean.shell-mode-light)
    ├── shell-system/styles/voyager.css            (.shell-style-voyager — balanced default; full baseline-style contract)
    ├── shell-system/styles/nautilus.css           (.shell-style-nautilus — sharp + dense, instrument-panel)
    ├── shell-system/styles/meadow.css             (.shell-style-meadow — soft + airy, counter to Nautilus)
    ├── shell-system/styles/observatory.css        (.shell-style-observatory — sharp + airy, scientific)
    ├── shell-system/styles/lantern.css            (.shell-style-lantern — soft + dense, counter to Observatory)
    ├── shell-system/components.css                (primitive component CSS — required)
    └── shell-system/dockview-theme.css            (dockview-react theme bridge — optional, only when using DockSurface)
```

All three appearance classes (`shell-theme-*`, `shell-mode-*`, `shell-style-*`) live on the same element — default the `<Shell>` root, SSR exception the `<html>` element. They are NOT split across ancestor elements. See §3.4.

## 3. Integration seams

Each seam below has a stable, mechanically-tested contract. Future systems plug in by populating the seam, not by extending primitives.

### 3.1 Tool catalog — the most-extended seam

A **system** (a logical subset of features: editor pack, brainstorm pack, db pack, plugin) contributes a `ToolCatalog`. The host composes them.

```ts
import {
  createToolRegistry, composeRegistries, defineTool, defineConfiguration,
  type ToolCatalog,
} from 'shell-system';

// System: editor pack
const editorCatalog: ToolCatalog = {
  tools: [
    defineTool<{ filename: string }>({
      id: 'editor',
      label: 'Editor',
      group: 'workspace',
      Component: Editor,
      configurations: [
        defineConfiguration({ id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } }),
      ],
    }),
  ],
};

// System: brainstorm pack
const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<{ layout: 'tree' | 'force' }>({
      id: 'node-map',
      label: 'Node Map',
      group: 'brainstorm',
      Component: NodeMap,
      configurations: [
        { id: 'tree', label: 'Hierarchical', params: { layout: 'tree' } },
        { id: 'force', label: 'Force-directed', params: { layout: 'force' } },
      ],
    }),
  ],
};

// Host composition — each system can come from a different package
const registry = composeRegistries(
  createToolRegistry(editorCatalog),
  createToolRegistry(brainstormCatalog),
);
```

**Each system MAY contribute multiple tools.** Each tool MAY contribute multiple named configurations. Configurations may be:

- **Built-in** — declared in the catalog (`configuration.source === 'builtin'`).
- **Saved** — created at runtime via `useSavedToolConfigurations(...).save()` (`source === 'saved'`).

Both flow through the same `AddToolMenu.savedConfigurations` prop so picker UIs treat them uniformly. When a pick should become a DockSurface panel, use `makePanelSpecFromToolPick({ registry, pick, savedConfigurations, id })`; it resolves both built-in and saved configs before baking params into `DockPanelSpec`. `registry.makePanelSpec(...)` intentionally resolves built-in catalog configs only.

For panels added after mount, use the live Dockview API with `addDockPanel(api, spec, { tools: registry.tools })`. Do not remount `<DockSurface>` just to append a panel; remounts reset tab/local tool state.

To mutate an existing panel in place — change its `toolId`, `params`, or `title` — use `replaceDockPanel(api, id, newSpec, { tools: registry.tools })`. Two branches by intent: when `newSpec.toolId` matches the existing panel's component, the helper calls `panel.api.updateParameters` so the tool keeps its scroll/focus/internal state; when the `toolId` differs, the panel is removed and re-added at the same group index, preserving tab position but remounting the underlying tool. Position preservation is the load-bearing invariant; if you need both branches in your UX (e.g., a right-click "configure" verb that may or may not change the tool), prefer this helper over hand-rolling a remove+add.

### 3.2 Modes — preconfigured workspace states

A mode is a named bundle of `{ layout?, actions?, onEnter?, onExit? }`. Consumers wire a mode to a runtime trigger (a Toolbar button, a keyboard shortcut, a router subscription).

```ts
const modes: Record<string, ModeConfig> = {
  brainstorm: {
    layout: { shell: { collapsed: { left: true, bottom: true } } },
    actions: { open: () => openDock('node-map', 'force') },
    onEnter: () => analytics.track('mode_enter', { mode: 'brainstorm' }),
  },
};

<Shell modes={modes} defaultActiveMode="code" onActiveModeChange={…}>…</Shell>
```

Lifecycle: previous mode's `onExit` fires before next mode's `onEnter`, exactly once per transition. Refs persist across StrictMode double-mount.

### 3.3 Persistence — controlled props + opt-in storage hook

Every stateful primitive exposes controlled props (`sizes`/`onSizesChange`, `collapsed`/`onCollapsedChange`, `layout`/`onLayoutChange`, `position`/`onPositionChange`). Consumers feed them from any state container. The shipped `useLocalStorageLayout` is a convenience; swap it for `useIndexedDBLayout`, `useServerSyncedLayout`, etc.

Keep persisted layout/config params serializable. Runtime callbacks, setters, sockets, AbortControllers, and other live process handles should flow through host context/event buses, not `DockPanelSpec.params`. The DB Explorer demo uses this pattern for query results: the panel params contain the SQL string, while the result callback lives in a local `QueryResultBus`.

For tool-saved configurations, swap the `SavedConfigurationsStorage` adapter:

```ts
useSavedToolConfigurations({
  storage: {
    read:  (toolId) => fetchFromAPI(toolId),
    write: (toolId, configs) => postToAPI(toolId, configs),
    clear: () => deleteAllFromAPI(),
  },
});
```

`clear()` is required on the interface so the hook's `clear()` can wipe every saved configuration this adapter owns — including tools the consumer has never read or written in the current session. The bundled localStorage adapter enumerates and removes every key with its configured prefix; custom adapters must do the equivalent (server DELETE, IndexedDB clear, etc.). Hooks that only wipe in-memory state would silently leak orphan entries on disk.

### 3.4 Theming — three independent axes

Every axis is **explicit**. There is no implicit baseline. An unclassed Shell has foundation tokens only (raw scales — `space-*`, fonts, motion, z-indices, `radius-pill`, leading) and renders without color or component-style — by design. To render a Shell, set all three appearance classes on the same element:

- **Theme** (`default` / `ocean` / consumer-authored) — via `.shell-theme-<name>` class. Controls color (channels + `*-color` aliases).
- **Mode** (`dark` / `light`) — via `.shell-mode-<mode>` class. Always paired with a theme on the same element; the theme×mode combination is what carries the color channels (see file list in §2).
- **Visual style** (`voyager` (balanced default; full baseline contract) / `nautilus` (sharp + dense) / `meadow` (soft + airy) / `observatory` (sharp + airy) / `lantern` (soft + dense) / consumer-authored) — via `.shell-style-<name>` class. Controls shape, density, padding, typography, divider thickness, opacity, motion-duration roles — explicitly **NOT** color (themes own that). The five built-in styles fill a 2×2 matrix plus a balanced center.

Canonical: `<Shell className="shell-theme-default shell-mode-dark shell-style-voyager" />`. All three appearance axes live on the same element. The classes are NOT split across ancestor elements — a Shell with `<html class="shell-theme-ocean"><body class="shell-mode-light">` no longer works. Pick ONE element (default `<Shell>`; SSR exception `<html>`) and put all three classes there.

These are pure CSS-class-driven; no JS theme provider, no React context. To switch appearance at runtime, toggle the className on the Shell root via React state. The test harness route `tests/e2e-app/src/routes/styles.tsx` exercises the full toolbar of style/theme/mode switches end-to-end via Playwright.

**Voyager is the full baseline-style contract**, not a no-op identity transform. It declares every component-style token (`radius-*`, `size-*`, `pad-*`, `divider-size`, `text-*`, `weight-*`, `letter-spacing-*`, `opacity-*`). The other four styles SOURCE `tokens/styles/voyager.json` in their builds and override selectively, so each emitted style CSS is a SELF-CONTAINED component-style surface — applying any single `.shell-style-*` class fully populates the token surface. There is no scenario where applying Voyager produces "the same as no class" — without Voyager (or another style class) the component-style tokens are undefined and components render with CSS initial values (no rounding, no padding, no header sizing).

**Tokens are HSL-channel encoded** — `--shell-accent: 20 71% 58%` — so derived alpha tokens (`--shell-accent-soft: hsl(var(--shell-accent) / 0.14)`) track overrides automatically. Components consume the wrapped `-color` aliases (`--shell-accent-color: hsl(var(--shell-accent))`) — these are the **primary** consumable form, NOT a backward-compat layer.

**Cascade rule (critical for theme authors).** The `*-color` aliases are re-emitted inside every theme×mode scope's selector, not just declared once at `:root`. This is what makes theme switching at the Shell-root work for descendant components — per W3C CSS Custom Properties Level 1, `var()` inside a custom-property substitutes at COMPUTED-VALUE TIME at the declaring element, and inheritance copies the substituted value. Without redeclaring `--shell-bg-2-color: hsl(var(--shell-bg-2))` inside `.shell-theme-default.shell-mode-dark { … }`, descendants would inherit the alias resolved against whatever theme was at `:root`. If you add a new theme: include `tokens/color-aliases.json` in its build's `source` array in `scripts/build-tokens.mjs` and keep `outputReferences: true`. The dock-surface theme bridge (`src/tokens/dockview-theme.css`) also depends on this — it maps `--dv-*` onto `--shell-*-color`, so the bridge inherits cascade-correctness for free.

**Dockview-theme bridge specificity (critical when bumping `dockview-react`).** `dockview-react` v6.x bakes a `dockview-theme-abyss` class onto its internal `.dv-shell` element — there is no opt-out prop. That descendant element sets every `--dv-*` to hardcoded dark colors at a scope CLOSER to the tab strip than our outer `.shell-dockview-theme` wrapper, which would shadow the bridge by inheritance and paint the tabs near-black even in light mode. The bridge counters this by declaring the same `--dv-*` mappings under a higher-specificity compound selector: `.shell-dockview-theme, .shell-dockview-theme [class*='dockview-theme-']`. Class+class (0,2,0) wins over `.dockview-theme-abyss` (0,1,0); the substring selector covers every other built-in theme class (abyss, dark, light, vs, dracula, nord, monokai, …) so the bridge stays robust if Dockview swaps its internal default. When upgrading `dockview-react`, re-verify the bridge by toggling the demo into light mode and inspecting the tab strip's computed `background-color` — it should resolve to `hsl(var(--shell-bg-2))`, not Dockview's `#1c1c2a`. Consumers that want a `DockviewTheme` object's CSS variables/colors (e.g. `themeAbyssSpaced`) to actually paint must opt out of the bridge via `<DockSurface dockviewTokenBridge={false} dockviewTheme={…} />` — otherwise the `[class*='dockview-theme-']` descendant selector here will overpaint them. The theme object's non-color fields (`gap`, `tabAnimation`, `dndOverlayMounting`, `tabGroupIndicator`, etc.) take effect with the bridge either on or off.

**Style intent matrix** — five styles fill the 2×2 + balanced center; a sixth style would need its own clear quadrant intent (see ROADMAP.md for breadth-vs-coverage tradeoffs):

|              | Sharp         | Soft       |
|---|---|---|
| **Dense**    | `nautilus`    | `lantern`  |
| **Airy**     | `observatory` | `meadow`   |
| **Balanced** | `voyager` (center; full baseline-style contract) |

The style / theme content contract is mechanically enforced by `tests/architecture-invariants.test.ts`: style JSONs may not declare color tokens (bg/fg/accent/border/ring/tab-group/status/tone) or `radius-pill`; theme JSONs may not declare geometry/typography tokens (radius/size/pad/space/text/weight/letter-spacing/divider/opacity/duration). The foundation/style content split is what makes the layer contract honest — `tokens/foundation.json` contains only raw scales (`space-*`, fonts, motion, z-indices, `radius-pill`, leading), and component-level style tokens (`size-header`, `pad-toolbar-item`, `weight-header`, etc.) live in `tokens/styles/voyager.json` as the baseline contract.

A new style overrides any of the style-axis tokens declared in `tokens/styles/voyager.json`: `radius-*`, `size-*`, `pad-*`, `divider-size`, `text-*`, `weight-header/label`, `letter-spacing-header/label`, `opacity-muted/disabled`. See README's "Adding a new style" recipe for the full file checklist.

**Where to apply appearance classes.** Two patterns are supported, both with all three classes on the same element:

- **Default — on the `<Shell>` root** (`className`). This is what §9 documents as canonical. It scopes theme/style/mode to the Shell subtree so a single page can host multiple Shells with different appearances (preview pane, docs viewer, embedded fixtures). Toggle via React state, e.g. by storing the three axis values and composing them into the `className` at render time. The harness route `tests/e2e-app/src/routes/styles.tsx` is a working reference for the toolbar wiring.
- **Exception — on `<html>` (or `<body>`)** for global app theming where one theme covers the whole document. This is the SSR/Next.js pattern (see §5.4): set the class server-side from a cookie so the first paint is correct. Use this only when the entire app shares one appearance and the inner Shell does NOT also assert appearance classes (otherwise the inner Shell wins for its subtree, which is the point of the Shell-root default).

If unsure: start with the Shell-root default. Move to `<html>` only when FOUC on first paint becomes a real problem AND you can guarantee the inner Shell does not double-assert appearance classes.

### 3.5 Composition — `asChild` via internal Slot

Every interactive primitive accepts `asChild` and clones a single child element while merging className, style, event handlers, and ref. The Slot helper at `src/internal/slot.ts` is a one-line swap target if you want to adopt Base UI / Radix Slot later.

```tsx
<Toolbar.Item asChild>
  <Link to="/docs">Docs</Link>
</Toolbar.Item>
```

**Event composition contract.** When a child handler and the slot's handler both fire (e.g. both have `onClick`), the child runs first. The slot's handler is skipped if the child called `event.preventDefault()` — matches Radix Slot semantics. Children can therefore opt-out of slot-default behavior on a per-event basis without dropping `asChild`.

### 3.6 Semantic landmarks — Shell regions

`Shell.{Top,Left,Right,Center,Bottom,Footer}` render semantic HTML5 elements so screen readers can navigate the shell skeleton structurally without an outline of generic divs. The mapping is part of the public contract:

| Region | Element | Implicit ARIA role |
|---|---|---|
| `Shell.Top` | `<header>` | `banner` |
| `Shell.Left` | `<aside>` | `complementary` |
| `Shell.Right` | `<aside>` | `complementary` |
| `Shell.Center` | `<main>` | `main` |
| `Shell.Bottom` | `<aside>` | `complementary` (a tool panel — terminal/output) |
| `Shell.Footer` | `<footer>` | `contentinfo` (statusbar) |

Consumers may rely on these landmarks when wiring `aria-labelledby`, skip-links, or programmatic focus moves. The contract is enforced by `tests/shell.test.tsx`'s landmark assertion test. **Do not regress this mapping without updating both** — the implicit role becomes a hidden API contract once consumers depend on it.

**Nested-shell escape hatch.** Every region accepts an `as` prop (`'header' | 'aside' | 'main' | 'footer' | 'section' | 'div'`) that overrides the rendered element. Use it when nesting one Shell inside an outer page that already owns the same landmarks — embedded previews, test fixtures, side-by-side IDE panes — so the document doesn't sprout duplicate `<main>` or `<header>` elements. `data-region` and the `.shell-region-*` class hooks are unchanged. The `as` opt-out is covered by `tests/shell.test.tsx` ("renders the element given via `as` instead of the default landmark").

## 4. Architectural invariants (mechanically enforced by `tests/invariants.test.ts`)

These DO NOT bend without flipping the test:

1. **Zero shell-system imports in tools** — any tool-component files in a consumer example (e.g. under `examples/<app>/src/tools/`) must have no `shell-system` imports (type-only counts). Tools must work standalone. (The historical reference was `examples/ide-demo/src/tools/`, deleted in the e2e-harness-extraction run; the invariant is preserved in `tests/invariants.test.ts` for any future tool-shaped example that lands.)
2. **No cross-primitive imports** — `src/{shell,panel,toolbar,splitter,split-surface,dock-surface}` cannot import from a sibling primitive. Shared code lives in `src/internal/`.
3. **No `src/internal/` leakage** — `src/index.ts` does not import from `src/internal/`. Internals stay internal.
4. **No bare hex / px outside tokens** — primitive CSS uses `var(--shell-*)` only. The 1px outline idiom is the single exception.
5. **Closed runtime dep set** — only `dockview-react`, `react-resizable-layout`, `react-resizable-panels`. No Radix, Base UI, MUI, Chakra, Mantine, Headless UI, Emotion, styled-components.

When extending: NEW primitives go in new top-level dirs and register themselves the same way. Cross-cutting helpers go in `src/internal/`. Adding to the runtime dep set requires editing the invariant test (visible, deliberate).

## 5. Deployment scenarios

Five common scenarios, each with directory layouts, build configuration, and integration patterns. **Pick the closest match and adapt.**

### 5.1 Regular repo — single package consuming shell-system

The simplest case: a Vite / CRA / Parcel app importing shell-system from npm.

```
my-app/
├── package.json                       (deps: shell-system, react, react-dom, dockview-react)
├── src/
│   ├── main.tsx                       (mounts <App />)
│   ├── App.tsx                        (composes Shell + tools + modes)
│   ├── catalog.ts                     (ToolCatalog — built-in tools)
│   ├── tools/                         (zero shell-system imports per invariant)
│   │   ├── Editor.tsx
│   │   ├── NodeMap.tsx
│   │   └── …
│   └── styles.css
└── vite.config.ts
```

**Build concerns:** CSS imports come from `'shell-system/foundation.css'`, `'shell-system/themes/<theme>-<mode>.css'`, `'shell-system/styles/<style>.css'`, `'shell-system/components.css'`, and optionally `'shell-system/dockview-theme.css'`; the package's `exports` map handles resolution. No build plugin needed.

**SSR:** Not applicable. All hooks SSR-safe via `typeof window` guards but no rendering happens server-side.

### 5.2 NX monorepo

Each "system" is its own NX library. The host app composes registries from multiple libs.

```
workspace/
├── nx.json
├── apps/
│   └── workspace-ide/                 (the host app — depends on every system lib it loads)
│       ├── src/
│       │   ├── App.tsx
│       │   └── compose-catalog.ts     (imports every system's catalog + composeRegistries)
│       └── project.json
├── libs/
│   ├── system-editor/                 (one "system" — own catalog + own tools)
│   │   ├── src/
│   │   │   ├── index.ts               (exports `editorCatalog: ToolCatalog`)
│   │   │   ├── tools/                 (Editor, MultiCursorEditor, DiffEditor, …)
│   │   │   └── configurations/
│   │   └── project.json
│   ├── system-brainstorm/             (NodeMap, Whiteboard, Mindmap)
│   ├── system-db/                     (TableExplorer, QueryRunner, SchemaViewer)
│   └── system-shared-ui/              (consumer-side primitives used inside tools)
└── tsconfig.base.json
```

**Pattern:** Each `libs/system-*/src/index.ts` exports a `ToolCatalog` (or a function that produces one). The host's `compose-catalog.ts`:

```ts
import { editorCatalog } from '@workspace/system-editor';
import { brainstormCatalog } from '@workspace/system-brainstorm';
import { dbCatalog } from '@workspace/system-db';
import { composeRegistries, createToolRegistry } from 'shell-system';

export const registry = composeRegistries(
  createToolRegistry(editorCatalog),
  createToolRegistry(brainstormCatalog),
  createToolRegistry(dbCatalog),
);
```

**NX-specific:** Use `nx graph` to verify libs are leaf-shaped (a system should not depend on the host). Tag each system lib `scope:system` and the host `scope:app`; enforce via `@nx/enforce-module-boundaries`.

**Lazy loading:** Wrap each system's tools in `React.lazy()` inside that system's catalog. Each catalog becomes a function returning `Promise<ToolCatalog>` if you need code-splitting at the system level — wire via `composeRegistries` only after the promises resolve.

### 5.3 Turbo monorepo

Same shape as NX, simpler tooling. Packages live under `packages/` and `apps/`; Turborepo handles pipeline orchestration.

```
workspace/
├── turbo.json                         (pipeline: build → typecheck → test → e2e)
├── apps/
│   └── ide/                           (host app)
└── packages/
    ├── system-editor/                 (publishable or workspace:*)
    ├── system-brainstorm/
    ├── system-db/
    └── shared-ui/
```

**Pattern:** Identical to NX. Each package exports a catalog; the host composes.

**Turbo-specific:** Use `dependsOn: ["^build"]` so each system builds before the host. If catalogs use React components, set `outputs: ["dist/**"]` so the dependency graph caches correctly.

**Workspace protocol:** `"shell-system": "workspace:*"` in package.json — pnpm/npm/yarn workspaces resolve to the local copy during dev. Once externalized, switch to `"shell-system": "^0.1.0"`.

### 5.4 Next.js standalone

App Router. Shell-system lives in client components. SSR considerations apply.

```
my-next-app/
├── next.config.js
├── app/
│   ├── layout.tsx                     (server component: theme class on <html>)
│   ├── page.tsx                       (server component: renders <IdeShell /> dynamic)
│   ├── ide/
│   │   ├── ide-shell.tsx              ('use client'; the App.tsx equivalent)
│   │   └── catalog.ts                 (must be client-safe — no fs / node-only imports)
│   └── globals.css                    (imports shell-system/*.css)
├── lib/
│   └── tools/                         (each tool is its own 'use client' module)
└── package.json
```

**Pattern:**

```tsx
// app/page.tsx — server component
import dynamic from 'next/dynamic';
const IdeShell = dynamic(() => import('./ide/ide-shell'), { ssr: false });
export default function Page() { return <IdeShell />; }
```

```css
/* app/globals.css */
@import 'shell-system/foundation.css';
@import 'shell-system/themes/default-dark.css';
@import 'shell-system/themes/default-light.css';
@import 'shell-system/styles/voyager.css';
@import 'shell-system/components.css';
@import 'shell-system/dockview-theme.css';
@import 'dockview-react/dist/styles/dockview.css';
```

**SSR caveats:**
- `dockview-react` does NOT support SSR — always wrap `<DockSurface>` consumers in `dynamic({ ssr: false })`.
- `useLocalStorageLayout` is SSR-safe (returns fallback when `typeof window === 'undefined'`).
- For global app theming under SSR, all three appearance classes (`shell-theme-*`, `shell-mode-*`, `shell-style-*`) belong on `<html>` for first-paint correctness — set them in the server `<RootLayout>` via the `className` prop based on a cookie or user preference. This is the **SSR exception** to the Shell-root default documented in §3.4 "Where to apply appearance classes." The inner Shell must NOT also assert its own appearance classes when using this pattern (otherwise it wins for its subtree).

**Theme class hydration:** to avoid FOUC, render the appearance classes server-side based on a cookie:

```tsx
// app/layout.tsx (server)
import { cookies } from 'next/headers';
export default function RootLayout({ children }) {
  const mode = cookies().get('mode')?.value === 'light' ? 'shell-mode-light' : 'shell-mode-dark';
  const className = `shell-theme-default ${mode} shell-style-voyager`;
  return <html className={className}><body>{children}</body></html>;
}
```

### 5.5 Nest.js backend + Vite frontend (split repo or monorepo)

Backend persists layouts; frontend renders shell-system.

```
workspace/
├── apps/
│   ├── api/                           (Nest.js — REST or tRPC for layouts + configs)
│   │   └── src/
│   │       ├── layouts/               (CRUD over SerializedShellLayout JSON)
│   │       ├── tool-configs/          (CRUD over saved ToolConfiguration[] per user×toolId)
│   │       └── catalog/               (server-side catalog metadata: tool descriptors WITHOUT
│   │                                   the React component, just id/label/icon/description/configs)
│   └── web/                           (Vite — frontend shell)
│       ├── src/
│       │   ├── App.tsx
│       │   ├── catalog.ts             (binds server descriptors to client React components)
│       │   ├── tools/
│       │   └── api-client.ts          (typed client for the Nest endpoints)
│       └── vite.config.ts
└── packages/
    └── catalog-schema/                (shared types — DTOs the API and web both depend on)
```

**Pattern:**

1. **Server-side descriptors** — Nest serves a metadata-only catalog (`{ id, label, group, configurations: [{ id, label, params }] }`). React components live on the frontend.

2. **Frontend binding** — at app boot, the web app fetches the descriptors and binds React components by id:

```ts
const serverDescriptors = await api.getCatalog();
const catalog: ToolCatalog = {
  tools: serverDescriptors.map((d) => ({
    ...d,
    Component: ToolComponents[d.id], // local registry: id → React component
  })),
};
```

3. **Saved-config storage adapter** — wire `useSavedToolConfigurations` to Nest:

```ts
useSavedToolConfigurations({
  storage: {
    read: (toolId) => apiClient.toolConfigs.list(toolId),       // GET
    write: (toolId, configs) => apiClient.toolConfigs.replace(toolId, configs),  // PUT
  },
});
```

(Note: `SavedConfigurationsStorage` is currently sync — for an async backend, wrap it with an in-memory cache + background sync, OR provide your own async-aware hook on top of the underlying primitives.)

4. **Layout persistence** — same pattern with `useLocalStorageLayout` swapped for a custom hook:

```ts
function useNestSyncedLayout(userId: string) {
  const [layout, setLocal] = useState<SerializedShellLayout>();
  useEffect(() => {
    api.layouts.get(userId).then(setLocal);
  }, [userId]);
  const setLayout = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(layout) : next;
      setLocal(resolved);
      api.layouts.put(userId, resolved);
    },
    [userId, layout],
  );
  return [layout, setLayout] as const;
}
```

**Nest-specific:** Use class-validator on the layout DTOs — `SerializedShellLayout` is a recursive shape so validate `shell.sizes` and `activeMode` strictly; treat `docks` JSON as opaque (it's dockview's contract, not yours).

## 6. Extension cheat-sheet

When a future system contributes to shell-system, choose the right seam:

| Adding… | Seam | File pattern |
|---|---|---|
| A new tool | `ToolDescriptor` in a `ToolCatalog` | `<system>/src/tools/<Tool>.tsx` + entry in `<system>/src/catalog.ts` |
| A new configuration for an existing tool | `ToolConfiguration` in the descriptor | `<system>/src/configurations/<config>.ts` |
| A new mode | `ModeConfig` map passed to `<Shell modes>` | host-app side; modes are NOT contributed by systems |
| A new theme | `tokens/themes/<name>/{dark,light}.json` + two BUILDS entries in `scripts/build-tokens.mjs` (one per mode; source: `[tokens/themes/<name>/<mode>.json, tokens/color-aliases.json]`, selector: `.shell-theme-<name>.shell-mode-<mode>`, `outputReferences: true` — see §3.4 cascade rule) + `tsup.config.ts` `TOKEN_CSS` rows + `package.json` exports + `tests/css-exports.test.ts` coverage | `.shell-theme-<name>` (paired with `.shell-mode-{dark,light}` on the same element) |
| A new visual style | `tokens/styles/<name>.json` (override any style-axis tokens — see §3.4) + BUILDS entry sourcing `[tokens/foundation.json, tokens/styles/voyager.json, tokens/styles/<name>.json]` with a filter that emits voyager+name (so the emitted CSS is self-contained) + tsup row + exports + coverage + (optional) add the new style id to the harness toolbar at `tests/e2e-app/src/routes/styles.tsx` | `.shell-style-<name>` |
| A new primitive | NEW top-level dir under `src/<primitive>/` | follows the existing primitive shape; `index.ts` barrel, co-located CSS, `tests/<primitive>.test.tsx` |
| A new persistence backend | implement `SavedConfigurationsStorage` and/or a custom `useLayout` hook | consumer-side; no library change |
| A new picker UI | use `registry.listTools()` + `registry.listConfigurations()` directly | replace `<AddToolMenu>` |
| A new platform integration (e.g. VS Code webview, Electron) | host-app side; shell-system is platform-agnostic | wrap with platform-specific persistence + bus |

## 7. Multi-tool composition pattern

When a single panel hosts multiple tools (e.g., a "workspace" tab that combines a NodeMap + a Notes pane), DO NOT extend `DockTool` to render multiple. Instead, compose at the **container** level:

```tsx
// A composite "workspace" tool — renders multiple sub-tools internally.
const Workspace: DockTool<{ subTools: Array<{ toolId: string; configId: string }> }> = ({ params, registry }) => (
  <SplitSurface orientation="horizontal">
    {params?.subTools.map((sub) => (
      <SplitSurface.Pane key={sub.toolId} id={sub.toolId}>
        <ToolHost registry={registry} toolId={sub.toolId} configId={sub.configId} />
      </SplitSurface.Pane>
    ))}
  </SplitSurface>
);
```

The `registry` prop needs to be threaded in via React context if you want the composite tool to inherit the host's registry without a hard import. A reusable pattern:

```tsx
const RegistryContext = createContext<ToolRegistry | null>(null);
export const useToolRegistry = () => useContext(RegistryContext)!;

// Then wrap App: <RegistryContext.Provider value={registry}>…</RegistryContext.Provider>
```

This is **consumer-side glue** — the library does not provide a `RegistryContext` because it would prevent multi-registry apps from disambiguating which registry a tool reads.

## 8. Common gotchas (for future agents)

1. **Tools must have zero shell-system value imports** — the invariant test catches this. `import type { DockTool }` is fine (erased at compile time); `import { DockTool }` is not. If a tool needs shell-system runtime values, accept them via props from the host.
2. **Catalogs should be stable references** — passing a fresh `{ tools: [...] }` to `createToolRegistry` on every render rebuilds the registry, which churns React tree identity. Build catalogs at module scope or `useMemo` them.
3. **`SerializedShellLayout.splitters` / `splitSurfaces` / `docks` are ADVISORY** — the library does not auto-populate them. Use them however you like.
4. **DockSurface dedup is structural (`JSON.stringify`)** — the `onLayoutChange={(l) => setLayout(l)}` pattern is safe even when `l` is a fresh object reference each emission.
5. **`useMode()` outside a `<Shell>` returns a no-op** — and dev-warns once. Useful for tools that may be rendered standalone in tests.
6. **`process.env.NODE_ENV` guards** — dev-mode warns are stripped by every modern bundler. Don't add runtime cost in prod.
7. **Strict-mode safety** — every effect that bookkeeps via refs (mode lifecycle, layout dedup) is designed to survive React 18+ double-mount. Don't add un-guarded side effects in effects.

## 9. Reference: starter-workspace + showcase + the e2e harness as the canonical examples

The integration reference is split across three workspaces, each with a deliberate scope:

- **`examples/starter-workspace/`** is the minimal-consumer reference. ~310 src-LOC. Demonstrates the canonical `preset.css` + `dockview-react/dist/styles/dockview.css` import pair, controlled layout persistence via `useLocalStorageLayout`, a flat tool registry typed with `satisfies DockSurfaceProps['tools']`, `<DockSurface>` with one initial panel, and an `addDockPanel`-based Toolbar action. Copy this as your scaffold.
- **`examples/showcase/`** is the polished bells-and-whistles consumer reference. ~1.2k src-LOC across 17 small files. One screen exercises every primitive composed cohesively: Shell with all 6 regions, `composeRegistries`-composed catalog with `AddToolMenu`, Cmd+K command palette with `useKeybinding` + `useCommandRegistry` + `useActiveView` gating, `replaceDockPanel` toolbar action, `Panel.ContextMenu` on the right rail, `useVersionedStorage` for appearance with a v1→v2 migrator, all three `Reveal` mount policies in the bottom rail, `CommandContributor` declarative variant, `useMode` + Shell `modes` with focus-mode layout, every exported icon, three-axis appearance switcher. Read this when you want to see "what does a real consumer wire?" — every tool prop is a typed `params` seam.
- **`tests/e2e-app/`** is the route-per-scenario test harness. Each route mounts the minimum library surface to host one Playwright spec — DockSurface replace, Shell + panel headers, theme/style/mode toolbar, composed registry + AddToolMenu, async context-menu resolver, story-switcher with v1→v2 versioned-storage migrator, empty-panel chooser flow, mixed dockview + traditional substrates. Read this when you need to see a specific seam wired up end-to-end.

Both workspaces run under `pnpm ready`. Specific files worth knowing:

- **Catalog (minimal)**: `examples/starter-workspace/src/catalog.tsx`
- **Catalog (composed)**: `tests/e2e-app/src/routes/tool-catalog.tsx` exercises `composeRegistries` + AddToolMenu
- **Tools shape (zero shell-system value imports)**: the invariant in `tests/invariants.test.ts` applies to every `examples/<app>/src/tools/` directory; `import type` is allowed, value imports are not — tools must work standalone at runtime
- **Modes**: harness routes mount real `ModeConfig` values where the spec needs them; `tests/e2e-app/src/routes/tool-catalog.tsx` shows the brainstorm-mode flow
- **Persistence**: `useLocalStorageLayout` in `examples/starter-workspace/src/App.tsx`; `useVersionedStorage` v1→v2 migrator in `tests/e2e-app/src/routes/story-persistence.tsx`
- **Theming axes**: `tests/e2e-app/src/routes/styles.tsx` exercises every style × theme × mode combination
- **AddToolMenu**: `tests/e2e-app/src/routes/tool-catalog.tsx` and `empty-panel.tsx`
- **E2E coverage**: `tests/e2e-app/e2e/*.spec.ts` (20 specs)

When in doubt, copy from `starter-workspace` first; reach for the harness only when you need to see a specific seam wired up.

## 10. How this document stays current

This file is mechanically validated against the source by `tests/architecture-invariants.test.ts`:

- Every component / hook / factory mentioned in §2 must export from `src/index.ts` AND appear in this file.
- Every CSS entry point mentioned in §2 must exist on disk.
- Every reference file mentioned in §9 must exist (currently `examples/starter-workspace/src/catalog.tsx` + `examples/starter-workspace/src/App.tsx` + `examples/showcase/src/App.tsx`).
- The README must reference this file by name.

If you add a public symbol, mention it in §2 and add it to the `expectedExports` array in `tests/architecture-invariants.test.ts`. The unit test will fail loudly if the doc drifts from reality.

For deeper accuracy (e.g. "the brainstorm-mode example actually opens a Node Map"), the Playwright tests at `tests/e2e-app/e2e/tool-catalog.spec.ts` verify the integration end-to-end against the harness's `tool-catalog` route.
