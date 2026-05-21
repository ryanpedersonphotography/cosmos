# Dockview-React 6.3 Reference

> Version: dockview-react 6.3.x | Peer: React >= 16.8
> Cosmos context: Wrapped by `DockSurface` in `libs/ui/shell-system/src/dock-surface/`.
> Agents should use the `DockSurface` API (not raw `DockviewReact`) for Cosmos work.

---

## Architecture Overview

```
DockviewReact (raw library component)
  └── DockSurface (Cosmos wrapper in shell-system)
        ├── tools registry: Record<string, DockTool<T>>
        ├── initialLayout: DockPanelSpec[]
        ├── layout/onLayoutChange: controlled mode
        └── dockview token bridge (CSS variable mapping)
```

---

## DockviewReact Component (Raw API)

```tsx
import { DockviewReact, type DockviewReadyEvent } from 'dockview-react';
import 'dockview-react/dist/styles/dockview.css';

function App() {
  const onReady = (event: DockviewReadyEvent) => {
    const { api } = event;
    api.addPanel({ id: 'panel-1', component: 'myComponent', title: 'Panel 1' });
  };

  return (
    <DockviewReact
      components={{ myComponent: MyPanel }}
      onReady={onReady}
      theme={themeAbyssSpaced}    // Optional built-in theme
    />
  );
}
```

### Key Props

| Prop | Type | Description |
|------|------|-------------|
| `components` | `Record<string, FC<IDockviewPanelProps>>` | Panel component registry |
| `onReady` | `(event: DockviewReadyEvent) => void` | Fires when API available |
| `theme` | `DockviewTheme` | Built-in or custom theme object |
| `watermarkComponent` | `FC` | Empty-area watermark |
| `tabComponents` | `Record<string, FC>` | Custom tab renderers |
| `rightHeaderActionsComponent` | `FC<IDockviewHeaderActionsProps>` | Right-side tab bar actions |
| `leftHeaderActionsComponent` | `FC<IDockviewHeaderActionsProps>` | Left-side tab bar actions |
| `prefixHeaderActionsComponent` | `FC<IDockviewHeaderActionsProps>` | Before-tabs actions |

---

## DockviewApi Methods

Obtained from `event.api` in `onReady`.

### Panel Management

```ts
// Add a panel
api.addPanel({
  id: 'unique-id',
  component: 'componentKey',          // Key in components registry
  title: 'Tab Title',
  params: { key: 'value' },           // Passed to component via props.params
  position: {
    referencePanel: 'other-panel-id',  // Position relative to existing panel
    direction: 'right',                // 'left' | 'right' | 'above' | 'below' | 'within'
  },
  inactive: false,                     // Add without activating
});

// Add to specific group
api.addPanel({
  id: 'panel-2',
  component: 'myComponent',
  position: {
    referenceGroup: groupRef,          // DockviewGroupPanel reference
    index: 0,                          // Tab index within group
  },
});

// Remove
api.removePanel(panel);                // IDockviewPanel reference

// Get
const panel = api.getPanel('panel-id');    // IDockviewPanel | undefined
const panels = api.panels;                  // IDockviewPanel[]
const groups = api.groups;                  // DockviewGroupPanel[]
const activePanel = api.activePanel;        // IDockviewPanel | undefined
const activeGroup = api.activeGroup;        // DockviewGroupPanel | undefined
```

### Layout Serialization

```ts
// Save layout
const snapshot = api.toJSON();              // SerializedDockview
localStorage.setItem('layout', JSON.stringify(snapshot));

// Restore layout
const saved = JSON.parse(localStorage.getItem('layout')!);
api.fromJSON(saved);                        // Replaces entire layout

// Listen for changes
const disposable = api.onDidLayoutChange(() => {
  const snap = api.toJSON();
  persist(snap);
});
disposable.dispose();  // Cleanup
```

### Group Management

```ts
api.addGroup();                             // Add empty group
api.removeGroup(group);                     // Remove group and its panels
const group = api.getGroup('group-id');     // DockviewGroupPanel | undefined
```

### Viewport

```ts
api.layout(width, height);                  // Resize
```

---

## IDockviewPanel / Panel API

Each panel exposes `panel.api` with:

```ts
panel.api.id;                               // string — unique panel id
panel.api.title;                            // string — tab title
panel.api.setTitle('New Title');
panel.api.component;                        // string — component key
panel.api.isActive;                         // boolean
panel.api.setActive();                      // Activate this panel
panel.api.group;                            // DockviewGroupPanel
panel.api.updateParameters({ key: 'new' }); // Update params without remount
panel.api.close();                          // Remove panel

// Events
panel.api.onDidActiveChange((e) => {});
panel.api.onDidVisibilityChange((e) => {});
panel.api.onDidDimensionsChange((e) => {});
```

---

## IDockviewPanelProps (Component Props)

```tsx
import type { IDockviewPanelProps } from 'dockview-react';

function MyPanel(props: IDockviewPanelProps) {
  const { api, containerApi, params } = props;
  // api: panel-level API (setTitle, close, etc.)
  // containerApi: top-level DockviewApi
  // params: custom params passed via addPanel
  return <div>{params.filename}</div>;
}
```

---

## Tab Customization

```tsx
import type { IDockviewHeaderActionsProps } from 'dockview-react';

// Custom tab-bar actions (right side of tab strip)
function TabActions(props: IDockviewHeaderActionsProps) {
  const { containerApi, group } = props;
  return <button onClick={() => containerApi.addPanel({ /* ... */ })}>+</button>;
}

<DockviewReact
  components={components}
  rightHeaderActionsComponent={TabActions}
  onReady={onReady}
/>
```

---

## Cosmos DockSurface (shell-system wrapper)

### DockSurface Props

| Prop | Type | Description |
|------|------|-------------|
| `tools` | `Record<string, DockTool<any>>` | Tool component registry (NOT dockview components) |
| `initialLayout` | `DockPanelSpec[]` | Declarative layout specs |
| `layout` | `SerializedDockLayout` | Controlled mode (overrides initialLayout) |
| `onLayoutChange` | `(layout: SerializedDockLayout) => void` | Fires on structural changes |
| `onReady` | `(api: DockviewApi) => void` | Imperative escape hatch |
| `dockviewTheme` | `DockviewTheme` | Pass-through to DockviewReact |
| `dockviewTokenBridge` | `boolean` (default: true) | Maps `--dv-*` to `--shell-*` tokens |

### DockTool<TParams>

Tools are simpler than raw dockview components — they receive only `{ params?: TParams }`:

```tsx
// Define a tool (Dockview-agnostic)
export type DockTool<TParams = void> = React.FunctionComponent<{ params?: TParams }>;

const FileTree: DockTool<{ rootPath: string }> = ({ params }) => (
  <div>Root: {params?.rootPath}</div>
);
```

### DockPanelSpec

```ts
interface DockPanelSpec<TParams = unknown> {
  id: string;            // Unique panel id
  toolId: string;        // Key into tools registry
  title?: string;        // Tab title (defaults to id)
  params?: TParams;      // Passed to tool's params prop
  position?: {
    referencePanel: string;
    direction?: 'left' | 'right' | 'above' | 'below' | 'within';
  };
}
```

### Usage

```tsx
import { DockSurface, type DockTool } from '@cosmos/shell-system';

const tools = {
  'notes': NotesScratchpad,
  'node-map': NodeMapTool,
};

<DockSurface
  tools={tools}
  initialLayout={[
    { id: 'notes-1', toolId: 'notes', title: 'Notes' },
    { id: 'map-1', toolId: 'node-map', title: 'Map',
      position: { referencePanel: 'notes-1', direction: 'right' } },
  ]}
/>
```

### Imperative Helpers

```ts
import { addDockPanel, replaceDockPanel } from '@cosmos/shell-system';

// Add a panel after mount
addDockPanel(api, {
  id: 'new-panel', toolId: 'notes', title: 'New Notes'
}, { tools });

// Replace panel content (preserves tab position)
replaceDockPanel(api, 'existing-id', {
  toolId: 'node-map',
  title: 'Map View',
  params: { zoom: 2 },
}, { tools });
```

---

## Dockview Token Bridge (CSS)

The `.shell-dockview-theme` class maps all `--dv-*` variables to `--shell-*` tokens:

```css
.shell-dockview-theme,
.shell-dockview-theme [class*='dockview-theme-'] {
  --dv-group-view-background-color: var(--shell-bg-1-color);
  --dv-tabs-and-actions-container-background-color: var(--shell-bg-2-color);
  --dv-activegroup-visiblepanel-tab-background-color: var(--shell-bg-1-color);
  --dv-activegroup-visiblepanel-tab-color: var(--shell-fg-color);
  --dv-drag-over-background-color: var(--shell-accent-soft);
  --dv-floating-box-shadow: var(--shell-shadow-float);
  /* ... full mapping in src/tokens/dockview-theme.css */
}
```

CSS requirement: consumers must import both:
1. `dockview-react/dist/styles/dockview.css` (structural)
2. Shell-system's `dockview-theme.css` (theming via `dockviewTokenBridge={true}`)

---

## DockviewTheme Behavioral Options

When using a `DockviewTheme` object, non-color fields take effect regardless of bridge:

| Field | Type | Description |
|-------|------|-------------|
| `gap` | `number` | Pixel gap between groups |
| `tabAnimation` | `boolean` | Animate tab transitions |
| `dndOverlayMounting` | `string` | Where DnD overlays mount |
| `tabGroupIndicator` | `string` | Active group indicator style |
