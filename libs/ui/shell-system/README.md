# shell-system

Composable React primitives for IDE-style application shells (think VS Code, Figma, Linear).

Six primitives — `Shell`, `Panel`, `Toolbar`, `Splitter`, `SplitSurface`, `DockSurface` — each independently liftable. The library is UI-lib-free (no Radix, MUI, Chakra, Mantine, Emotion, styled-components), themed entirely via CSS custom properties, and ships dual ESM+CJS with strict TypeScript and co-located CSS.

## Install

```sh
pnpm add shell-system dockview-react react-resizable-layout react-resizable-panels
```

Three CSS entry points — pull in independently so you can override `--shell-*` tokens at `:root` and still get the primitive styles:

```ts
import 'shell-system/tokens.css';         // Default --shell-* palette (dark)
import 'shell-system/styles.css';         // Primitive styles (Panel, Toolbar, Splitter, …)
import 'shell-system/dockview-theme.css'; // Maps --dv-* → --shell-* (only if you use DockSurface)
import 'dockview-react/dist/styles/dockview.css'; // Base dockview structural CSS
```

## Composition seam

```
Shell ──── Top / Left / Center / Right / Bottom / Footer  (CSS-grid scaffold)
  │
  ├─ Toolbar     ─── horizontal/vertical button + label row
  ├─ Panel       ─── header + body container (Panel.Header, Panel.Body, PanelAction)
  ├─ Splitter    ─── bare two-pane resizable divider (uses useSplitter under the hood)
  ├─ SplitSurface ── N-pane resizable group (wraps react-resizable-panels)
  └─ DockSurface  ── tabbed/dockable area (wraps dockview-react)

Tools (leaf components rendered inside Panel / SplitSurface.Pane / DockSurface tabs)
  └─ ZERO shell-system imports — independently testable
```

## 5-line quickstart

```tsx
import { Shell, Panel, Toolbar, DockSurface } from 'shell-system';

export const App = () => (
  <Shell defaultSizes={{ top: 32, left: 240, right: 280, bottom: 200, footer: 22 }}>
    <Shell.Top><Toolbar>{/* menu */}</Toolbar></Shell.Top>
    <Shell.Left><Panel>{/* file tree */}</Panel></Shell.Left>
    <Shell.Center><DockSurface tools={{ editor: Editor }} /></Shell.Center>
  </Shell>
);
```

A full annotated example lives at `examples/ide-demo/` — runnable with `pnpm --filter ide-demo dev`.

## Primitive cheat sheet

| Primitive | Owns | Controlled props | Persistence id |
|---|---|---|---|
| `Shell` | Six-region CSS-grid scaffold; edge resizers; mode state | `sizes` / `onSizesChange`, `collapsed` / `onCollapsedChange`, `activeMode` / `onActiveModeChange` | (region keys) |
| `Panel` | Header + body shell — no state | — | — |
| `Toolbar` | Item + Spacer + Divider + Label — no state | — | — |
| `Splitter` | Single resizable divider | `position` / `onPositionChange` | `id` |
| `SplitSurface` | N-pane resizable group | `layout` / `onLayoutChange` (settle-time) | `id`, plus per-Pane `id` |
| `DockSurface` | Tabbed/dockable area | `layout` (full dockview JSON) / `onLayoutChange` | `id` |

JSDoc on every export is the authoritative API reference; `pnpm typecheck` should be your first stop when in doubt.

## Splitter vs SplitSurface

Use **Splitter** when:
- You have exactly **two** panes
- You want a **headless** hook (`useSplitter`) and full control over the surrounding flex/grid
- The split is part of a custom layout where neither pane is a `react-resizable-panels` Panel

Use **SplitSurface** when:
- You have **two or more** panes
- You want **collapsible / nestable** panes with imperative refs (`useGroupRef`, `usePanelRef`)
- You want the underlying `react-resizable-panels` settle-time callbacks for persistence
- You want auto-injected separators between panes

Shell's own edge resizers are built on `useSplitter` internally — you never need to wire Splitter at the Shell boundary.

## Controlled / uncontrolled

Every stateful primitive follows the Radix-style fork: `defaultX` seeds initial state when uncontrolled; `x` + `onXChange` takes over when controlled. Mix freely — control only the regions you care about and let the rest stay uncontrolled.

```tsx
<Shell
  defaultSizes={{ left: 240, right: 280 }}
  sizes={{ left: persisted.left }}          // ← only `left` is controlled
  onSizesChange={(sizes) => persist(sizes)}
>
  …
</Shell>
```

## Modes

A mode is a named layout preset + optional lifecycle hooks + a typed action registry. Wire `modes` + `activeMode` to Shell; consume from anywhere inside the tree with `useMode()`.

```tsx
const modes: Record<string, ModeConfig> = {
  code:  { layout: { shell: { sizes: { left: 240, right: 280, … } } } },
  focus: { layout: { shell: { collapsed: { left: true, right: true } } } },
  pomodoro: {
    onEnter: () => startTimer(),
    onExit:  () => clearTimer(),
    actions: { start, pause, reset },        // surfaced via useMode().actions
  },
};

<Shell modes={modes} defaultActiveMode="code" onActiveModeChange={(m) => /* apply m.layout */}>
  …
</Shell>
```

Lifecycle is deterministic: previous mode's `onExit` fires *before* the next mode's `onEnter`, exactly once each per transition.

## Persistence

Layouts are plain JSON (`SerializedShellLayout`). The library has no hard storage dependency — wire whatever backend you want to the controlled props. An opt-in localStorage adapter is shipped for the common case:

```tsx
import { useLocalStorageLayout } from 'shell-system';

const [layout, setLayout] = useLocalStorageLayout('my-app.layout');

<Shell
  sizes={layout?.shell?.sizes}
  onSizesChange={(sizes) => setLayout({ ...layout, shell: { ...layout?.shell, sizes } })}
>
  …
</Shell>
```

The adapter is SSR-safe (`typeof window` guard) and silently falls back when JSON is corrupted or `setItem` throws (quota errors are dev-warned, in-memory state still updates).

For other backends — IndexedDB, server sync, file write — wire the controlled props directly; the library doesn't care where bytes go.

## DockSurface tool contract

A *tool* is any function component matching `DockTool<TParams>`:

```tsx
type DockTool<TParams = void> = React.FC<{ params?: TParams }>;
```

Tools have **zero shell-system imports** (enforced by `tests/invariants.test.ts`). Pass a `Record<id, Component>` to `DockSurface.tools`, declare a layout with `initialLayout` (or controlled `layout`), and reference tools by id:

```tsx
const tools = { editor: Editor, files: FileTree };
const initialLayout = [
  { id: 'main', toolId: 'editor', title: 'main.tsx', params: { filename: 'main.tsx' } },
  { id: 'tree', toolId: 'files', position: { referencePanel: 'main', direction: 'left' } },
];
```

Unknown `toolId`s in `initialLayout` are caught by a dev-mode `console.warn` and the panel is silently skipped (no render crash).

## Architecture invariants

Enforced mechanically by `tests/invariants.test.ts`:

1. **Tool zero-imports** — files under `examples/ide-demo/src/tools/` have zero `shell-system` imports (type-only counts).
2. **Primitive isolation** — no primitive directory imports from a sibling primitive; share via `src/internal/`.
3. **Public/private boundary** — `src/index.ts` never imports from `src/internal/`.
4. **CSS tokenization** — hex literals live only in `src/tokens/tokens.css`; primitive CSS uses `var(--shell-*)` tokens, no bare px (1px outline excepted).
5. **Dependency closure** — three runtime deps only: `dockview-react`, `react-resizable-layout`, `react-resizable-panels`. No Radix, Base UI, MUI, Chakra, Mantine, Headless UI, Emotion, styled-components.

## Verification

```sh
pnpm typecheck                          # strict TS, no emit
pnpm test --run                         # vitest unit suite (140 tests)
pnpm build                              # dual ESM + CJS + .d.ts via tsup
pnpm --filter ide-demo build            # demo Vite build
pnpm --filter ide-demo e2e              # Playwright Chromium smoke (6 tests, ~7s)
pnpm --filter ide-demo e2e:ui           # Playwright trace viewer
```

Playwright coverage roadmap (full E2E, visual regression, cross-browser): `examples/ide-demo/e2e/ROADMAP.md`.

## Project layout

```
src/
├── shell/             Shell + useShell + useMode (re-exports useMode from below)
├── panel/             Panel + Panel.Header + Panel.Body + PanelAction
├── toolbar/           Toolbar + Item + Spacer + Divider + Label
├── splitter/          Splitter + Splitter.Handle (re-exports useSplitter)
├── split-surface/     SplitSurface + Pane + react-resizable-panels passthroughs
├── dock-surface/      DockSurface + DockTool + dockview-react passthroughs
├── persistence/       useLocalStorageLayout
├── types/             SerializedShellLayout, SerializedDockLayout, ModeConfig
├── tokens/            tokens.css, dockview-theme.css
└── internal/          Shared helpers (cx, useSplitter) — NOT exported
```

## License

UNLICENSED — private. Reach out before reusing.
