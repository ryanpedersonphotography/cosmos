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
- **Persistence** (`useLocalStorageLayout`, `SerializedShellLayout`) — opt-in localStorage adapter; consumers can swap any storage backend.

## 2. Public API map (single source of truth: `src/index.ts`)

```
shell-system
├── Components
│   ├── Shell / Shell.{Top,Left,Center,Right,Bottom,Footer}
│   ├── Panel / Panel.Header / Panel.Body / PanelAction
│   ├── Toolbar / Toolbar.{Item,Spacer,Divider,Label}
│   ├── Splitter / Splitter.Handle
│   ├── SplitSurface / SplitSurface.Pane
│   ├── DockSurface
│   ├── ToolHost
│   └── AddToolMenu
├── Hooks
│   ├── useShell()
│   ├── useMode()
│   ├── useSplitter()
│   ├── useLocalStorageLayout()
│   ├── useSavedToolConfigurations()
│   └── (react-resizable-panels passthroughs) useDefaultLayout / useGroupRef / usePanelRef / …
├── Factories
│   ├── createToolRegistry(catalog)
│   ├── composeRegistries(...registries)
│   ├── defineTool<TParams>(descriptor)
│   └── defineConfiguration<TParams>(config)
├── Types
│   ├── ShellProps / ShellSizes / ShellCollapsed / ShellRegion / UseShellResult / UseModeResult
│   ├── PanelProps / PanelTone / PanelHeaderProps / PanelBodyProps / PanelActionProps
│   ├── ToolbarProps / ToolbarTone / ToolbarSize / ToolbarOrientation / ToolbarItemProps / ToolbarLabelProps
│   ├── SplitterProps / SplitterHandleProps / SplitterAxis / UseSplitterOptions / UseSplitterResult
│   ├── SplitSurfaceProps / SplitSurfacePaneProps / SplitSurfaceOrientation / Layout / LayoutStorage
│   ├── DockSurfaceProps / DockTool / DockPanelSpec / DockPanelDirection
│   ├── DockviewApi / DockviewReadyEvent / IDockviewPanelProps (passthroughs)
│   ├── ModeConfig / SerializedShellLayout / SerializedDockLayout
│   ├── ToolCatalog / ToolDescriptor / ToolConfiguration / ToolRegistry
│   ├── ToolHostProps / AddToolMenuProps / ToolPick
│   ├── SavedConfigurationsStorage / UseSavedToolConfigurationsOptions / UseSavedToolConfigurationsResult
└── CSS entry points (peer imports in the consumer)
    ├── shell-system/tokens.css                    (baseline :root — full token surface + default-dark colors)
    ├── shell-system/themes/default-light.css      (.shell-light class override for the default theme)
    ├── shell-system/themes/ocean-dark.css         (alternative theme — dark)
    ├── shell-system/themes/ocean-light.css        (compound + ancestor-split selectors)
    ├── shell-system/styles/voyager.css            (balanced default — no-op explicit baseline)
    ├── shell-system/styles/nautilus.css           (sharp + dense — instrument-panel)
    ├── shell-system/styles/meadow.css             (soft + airy — calm, counter to Nautilus)
    ├── shell-system/styles/observatory.css        (sharp + airy — scientific, data-focused)
    ├── shell-system/styles/lantern.css            (soft + dense — warm-workbench, counter to Observatory)
    ├── shell-system/styles.css                    (primitive component styles)
    └── shell-system/dockview-theme.css            (dockview-react theme bridge)
```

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

Both flow through the same `AddToolMenu.savedConfigurations` prop so picker UIs treat them uniformly.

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

For tool-saved configurations, swap the `SavedConfigurationsStorage` adapter:

```ts
useSavedToolConfigurations({
  storage: {
    read:  (toolId) => fetchFromAPI(toolId),
    write: (toolId, configs) => postToAPI(toolId, configs),
  },
});
```

### 3.4 Theming — three independent axes

- **Mode** (`dark` / `light`) — via `.shell-light` class. Dark is the baseline (`:root`).
- **Theme palette** (`default` / `ocean` / consumer-authored) — via `.shell-theme-<name>` class. Controls color.
- **Visual style** (`voyager` (balanced default) / `nautilus` (sharp + dense) / `meadow` (soft + airy) / `observatory` (sharp + airy) / `lantern` (soft + dense) / consumer-authored) — via `.shell-style-<name>` class. Controls shape, density, padding, typography, divider thickness, opacity, motion duration — explicitly **NOT** color (themes own that). The five built-in styles form a 2×2 matrix plus a balanced center; Voyager IS the baseline so `.shell-style-voyager` is a no-op explicit class.

These compose freely: `<html class="shell-light shell-theme-ocean shell-style-observatory">`. All three are CSS-class-driven; no JS theme provider, no React context. The three classes can also be split across ancestor elements (`<html class="shell-theme-ocean"><body class="shell-light">`) — `tokens/themes/ocean-light.css` selector handles compound + both ancestor orderings.

**Tokens are HSL-channel encoded** — `--shell-accent: 20 71% 58%` — so derived alpha tokens (`--shell-accent-soft: hsl(var(--shell-accent) / 0.14)`) track overrides automatically. Components consume the wrapped `-color` aliases (`--shell-accent-color: hsl(var(--shell-accent))`) — these are the **primary** consumable form, NOT a backward-compat layer.

**Cascade rule (critical for theme authors).** The `*-color` aliases are emitted at every theme scope's selector, not just `:root`. This is what makes cross-scope theme composition work — without it, an alias defined on `:root` would bake `:root`'s channel value and inheriting elements would see the wrong color. If you add a new theme: include `tokens/color-base.json` in its build's `source` array and set `outputReferences: true` in `scripts/build-tokens.mjs`. The dock-surface theme bridge (`src/tokens/dockview-theme.css`) also depends on this — it maps `--dv-*` onto `--shell-*-color`, so the bridge inherits cascade-correctness for free.

**Selector cost at N axes.** Each (theme × mode) compound currently emits 3 selectors to support split-across-ancestors application (`compound`, `theme-then-mode`, `mode-then-theme` — see the selector list in `ocean-light.css`). A third independent color axis (e.g. `shell-high-contrast`) would push this to 7+ selectors per compound — a real combinatorial cost, and a build-script complexity tax. If you add a third axis, consider either (a) **single-element-only application** — require all axes on the same element so each compound emits just one selector at the cost of the "theme on `<html>`, mode on `<Shell>`" convenience; or (b) **non-overlapping token partitions** — design the axes so they touch disjoint token sets, eliminating the need for compound selectors entirely. The current 2-axis setup pays the combinatorial cost willingly because the split-across-ancestors capability is genuinely useful (global theme + per-shell mode).

**Style intent matrix** (informs where future styles slot in):

|              | Sharp         | Soft       |
|---|---|---|
| **Dense**    | `nautilus`    | `lantern`  |
| **Airy**     | `observatory` | `meadow`   |
| **Balanced** | `voyager` (center; no-op explicit baseline) |

The style / theme content contract is mechanically enforced by `tests/architecture-invariants.test.ts`: style JSONs may not declare color tokens (bg/fg/accent/border/ring/tab-group/status/tone) or `radius-pill`; theme JSONs may not declare geometry/typography tokens (radius/size/pad/space/text/weight/letter-spacing/divider/opacity/duration).

A new style overrides any of the style-axis tokens declared in `tokens/base.json`: `radius-*`, `size-*`, `pad-*`, `text-*`, `weight-header/label`, `letter-spacing-header/label`, `opacity-muted/disabled`, `divider-size`. See README's "Adding a new style" recipe for the full file checklist.

**Where to apply appearance classes.** The library scope is per-Shell theming, not global app theming. Two patterns are supported:

- **Default — on the `<Shell>` root** (`className` / `data-theme` / `data-style` / `data-mode`). This is what `examples/ide-demo` does and what §9 documents as canonical. It scopes theme/style/mode to the Shell subtree so a single page can host multiple Shells with different appearances (preview pane, docs viewer, embedded fixtures). Toggle via React state and the demo's `getAppearanceClassName()` helper at `examples/ide-demo/src/appearance.ts`.
- **Exception — on `<html>` (or `<body>`)** for global app theming where one theme covers the whole document. This is the SSR/Next.js pattern (see §5.4): set the class server-side from a cookie so the first paint is correct. Use this only when the entire app shares one theme. The `<html class="…">` selectors in the generated CSS (`:root.shell-light, .shell-light`) accept either form.

If unsure: start with the Shell-root default. Move to `<html>` only when FOUC on first paint becomes a real problem.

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

1. **Zero shell-system imports in tools** — files under `examples/ide-demo/src/tools/` must have no `shell-system` imports (type-only counts). Tools must work standalone.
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

**Build concerns:** CSS imports must come from `'shell-system/tokens.css'` etc.; the package's `exports` map handles resolution. No build plugin needed.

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
@import 'shell-system/tokens.css';
@import 'shell-system/themes/default-light.css';
@import 'shell-system/styles.css';
@import 'shell-system/dockview-theme.css';
@import 'dockview-react/dist/styles/dockview.css';
```

**SSR caveats:**
- `dockview-react` does NOT support SSR — always wrap `<DockSurface>` consumers in `dynamic({ ssr: false })`.
- `useLocalStorageLayout` is SSR-safe (returns fallback when `typeof window === 'undefined'`).
- For global app theming under SSR, the `.shell-light` / `.shell-theme-*` / `.shell-style-*` classes belong on `<html>` for first-paint correctness — set them in the server `<RootLayout>` via the `className` prop based on a cookie or user preference. This is the **SSR exception** to the Shell-root default documented in §3.4 "Where to apply appearance classes."

**Theme class hydration:** to avoid FOUC, render the theme class server-side based on a cookie:

```tsx
// app/layout.tsx (server)
import { cookies } from 'next/headers';
export default function RootLayout({ children }) {
  const theme = cookies().get('theme')?.value === 'light' ? 'shell-light' : '';
  return <html className={theme}><body>{children}</body></html>;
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
| A new theme | `tokens/themes/<name>/{dark,light}.json` + BUILDS entry in `scripts/build-tokens.mjs` (include `tokens/color-base.json` in source, `outputReferences: true` — see §3.4 cascade rule) + `tsup.config.ts` `TOKEN_CSS` row + `package.json` exports + `tests/css-exports.test.ts` coverage | `.shell-theme-<name>` |
| A new visual style | `tokens/styles/<name>.json` (override any style-axis tokens — see §3.4) + BUILDS entry + tsup row + exports + coverage + (optional) extend ide-demo `AppearanceStyle` in `examples/ide-demo/src/appearance.ts` | `.shell-style-<name>` |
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

1. **Tools must have zero shell-system imports** — the invariant test catches this. If a tool needs shell-system types, accept them via props from the host. **Do not** import `type { DockTool }` inside a tool file.
2. **Catalogs should be stable references** — passing a fresh `{ tools: [...] }` to `createToolRegistry` on every render rebuilds the registry, which churns React tree identity. Build catalogs at module scope or `useMemo` them.
3. **`SerializedShellLayout.splitters` / `splitSurfaces` / `docks` are ADVISORY** — the library does not auto-populate them. Use them however you like.
4. **DockSurface dedup is structural (`JSON.stringify`)** — the `onLayoutChange={(l) => setLayout(l)}` pattern is safe even when `l` is a fresh object reference each emission.
5. **`useMode()` outside a `<Shell>` returns a no-op** — and dev-warns once. Useful for tools that may be rendered standalone in tests.
6. **`process.env.NODE_ENV` guards** — dev-mode warns are stripped by every modern bundler. Don't add runtime cost in prod.
7. **Strict-mode safety** — every effect that bookkeeps via refs (mode lifecycle, layout dedup) is designed to survive React 18+ double-mount. Don't add un-guarded side effects in effects.

## 9. Reference: the demo as the canonical example

`examples/ide-demo/` is the integration reference. It demonstrates every seam:

- **Catalog**: `examples/ide-demo/src/catalog.tsx`
- **Tools**: `examples/ide-demo/src/tools/*` (zero shell-system imports — enforced by `tests/invariants.test.ts`)
- **Modes** (including brainstorm): `examples/ide-demo/src/App.tsx`
- **Persistence**: `useLocalStorageLayout` in `App.tsx`
- **Theming axes**: `examples/ide-demo/src/appearance.ts` (typed `AppearanceTheme | AppearanceStyle | AppearanceMode` unions + option arrays + `getAppearanceClassName()` helper) and `examples/ide-demo/src/AppearanceControls.tsx` (data-driven `<Toolbar.Item>` segments). Classes are applied to the `<Shell>` root via `className` + `data-theme` / `data-style` / `data-mode` (NOT to `<html>` — themes scope to the Shell subtree, which is what enables theme isolation per Shell).
- **AddToolMenu**: opens via "+ Add" toolbar item
- **E2E coverage**: `examples/ide-demo/e2e/{smoke,tool-catalog,themes,styles}.spec.ts` — exercise every seam through the live demo

When in doubt, copy from there.

## 10. How this document stays current

This file is mechanically validated against the source by `tests/architecture-invariants.test.ts`:

- Every component / hook / factory mentioned in §2 must export from `src/index.ts` AND appear in this file.
- Every CSS entry point mentioned in §2 must exist on disk.
- Every demo file referenced in §9 must exist.
- The README must reference this file by name.

If you add a public symbol, mention it in §2 and add it to the `expectedExports` array in `tests/architecture-invariants.test.ts`. The unit test will fail loudly if the doc drifts from reality.

For deeper accuracy (e.g. "the brainstorm-mode example actually opens a Node Map"), the Playwright smoke tests at `examples/ide-demo/e2e/tool-catalog.spec.ts` verify the integration end-to-end.
