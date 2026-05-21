# react-resizable-panels v4 reference

Source-of-truth synthesis for shell-system step 5 (SplitSurface). Cross-checked against:

- Installed types: `/Users/ryanpederson/Cosmos/shell-system/node_modules/.pnpm/react-resizable-panels@4.11.1_react-dom@19.2.6_react@19.2.6__react@19.2.6/node_modules/react-resizable-panels/dist/react-resizable-panels.d.ts`
- Installed version: `4.11.1` (per `package.json` of the same path)
- Docs site source: https://github.com/bvaughn/react-resizable-panels (main branch, all `src/routes/*.tsx` and `src/routes/examples/*.tsx` read verbatim)
- Docs site advertises version `4.0.8` as "current"; installed is `4.11.1`. **Drift is additive** — every prop, hook, type, and method named in the docs is present in the 4.11.1 `.d.ts`; 4.11.1 adds non-breaking refinements (`onLayoutChanged`, `groupResizeBehavior`, `disableDoubleClick`, `data-disabled`, `:focus-visible` separator selectors). No breaking changes between docs site and installed types.

## Orientation: what changed v3 to v4

v4 is a **rename-only major** at the export surface, motivated by aligning with web standards (WAI-ARIA, CSS):

- `PanelGroup` → **`Group`**
- `PanelResizeHandle` → **`Separator`** (matches ARIA `role="separator"`)
- `direction` prop → **`orientation`** prop (matches `aria-orientation`)
- `autoSaveId` prop (v3) → **`useDefaultLayout` hook** (v4) for layout persistence
- `onCollapse` / `onExpand` callbacks (v3) → unified **`onResize`** callback (v4); collapse state inferred via imperative API or by reading the size from `onResize`
- Size props now accept **pixels, percentages, em/rem, vh/vw** (v3 was percent-only)

The canonical v4 pattern is `<Group><Panel/><Separator/><Panel/></Group>` with `useDefaultLayout` for persistence and `useGroupRef` / `usePanelRef` for imperative control.

## Public exports

All symbols are imported from the single root: `import { ... } from "react-resizable-panels"`.

### Components
- `Group` — container
- `Panel` — pane
- `Separator` — divider / drag handle (ARIA `role="separator"`)

### Hooks
- `useDefaultLayout` — persistence wiring (returns `{ defaultLayout, onLayoutChange, onLayoutChanged }`)
- `useGroupRef` — typed `RefObject<GroupImperativeHandle | null>`
- `useGroupCallbackRef` — typed `[GroupImperativeHandle | null, setter]` tuple (shareable ref)
- `usePanelRef` — typed `RefObject<PanelImperativeHandle | null>`
- `usePanelCallbackRef` — typed `[PanelImperativeHandle | null, setter]` tuple (shareable ref)

### Types
- `GroupProps`, `PanelProps`, `SeparatorProps`
- `GroupImperativeHandle`, `PanelImperativeHandle`
- `Layout` — `{ [panelId: string]: number }` (panel id → percentage 0..100)
- `LayoutStorage` — `Pick<Storage, "getItem" | "setItem">`
- `PanelSize` — `{ asPercentage: number; inPixels: number }`
- `Orientation` — `"horizontal" | "vertical"`
- `SizeUnit` — `"px" | "%" | "em" | "rem" | "vh" | "vw"`
- `OnGroupLayoutChange`, `OnPanelResize` (convenience aliases)

### Utilities
- `isCoarsePointer(): boolean` — returns memoized `matchMedia("(pointer: coarse)")` result.

## Group props

Type: `HTMLAttributes<HTMLDivElement> &` the table below. Renders as `<div data-group data-testid="<id>" id="<id>">`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode \| undefined` | — | `Panel` and `Separator` children. Must be **direct DOM children** (no wrapping `<div>` between them and the Group). |
| `className` | `string \| undefined` | — | CSS class on the root div. |
| `defaultLayout` | `Layout \| undefined` | — | Initial layout map (`{ panelId: percentage }`). Used for persistence — pass the value returned by `useDefaultLayout`. Slight server-rendering layout shift possible with percentage defaults. |
| `disableCursor` | `boolean \| undefined` | `false` | Disables the library's custom drag-state mouse cursors. |
| `disabled` | `boolean \| undefined` | `false` | Disables all resize within the group. |
| `elementRef` | `Ref<HTMLDivElement \| null>` | — | Ref to the root `<div>`. |
| `groupRef` | `Ref<GroupImperativeHandle \| null>` | — | Ref for the imperative API (`getLayout` / `setLayout`). |
| `id` | `string \| number \| undefined` | `useId()` | Unique group id; also assigned to `data-group` and `id` attributes. |
| `onLayoutChange` | `(layout: Layout) => void` | — | Fires on **every pointer move** during a drag. Use `onLayoutChanged` for persistence. |
| `onLayoutChanged` | `(layout: Layout) => void` | — | Fires **once after** the layout settles (pointer release). Recommended for storage writes. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Resize axis. |
| `resizeTargetMinimumSize` | `{ coarse: number; fine: number }` | (library default) | Hit-target size for drag affordance — coarse (touch) vs. fine (mouse). |
| `style` | `CSSProperties \| undefined` | — | Inline styles. **Cannot override** `display`, `flex-direction`, `flex-wrap`, `overflow` (set as inline styles by the library). |

Defaults baked into the root: `height: 100%`. Vertical groups need an explicit height somewhere up the chain (see Gotchas).

## Panel props

Type: `Omit<HTMLAttributes<HTMLDivElement>, "onResize"> &` the table below. Renders as `<div data-panel data-testid="<id>" id="<id>">`. Must be a **direct DOM child** of its `Group`.

Size values accept: number (= pixels), string `"NN%"` or unitless string (= percentage), `"NNpx"`, `"NNem"`, `"NNrem"`, `"NNvh"`, `"NNvw"`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Panel content (rendered inside a nested `<div>`). |
| `className` | `string \| undefined` | — | Applied to the **nested inner div**, not the outer `data-panel` div, to avoid breaking flex layout. |
| `collapsedSize` | `number \| string \| undefined` | `0%` | Size the panel snaps to when collapsed. |
| `collapsible` | `boolean \| undefined` | `false` | Allow collapse when dragged below `minSize` (threshold is half of `minSize`). |
| `defaultSize` | `number \| string \| undefined` | auto (equal share) | Initial size. Set `0` (or `"0%"`) with `collapsible` for "collapsed by default". |
| `disabled` | `boolean \| undefined` | `false` | Panel cannot be resized directly **or indirectly** (other panels can still resize each other). Still resizable via imperative API. |
| `elementRef` | `Ref<HTMLDivElement \| null>` | — | Ref to the root panel `<div>`. |
| `groupResizeBehavior` | `"preserve-relative-size" \| "preserve-pixel-size"` | `"preserve-relative-size"` | Behavior when the group itself is resized. `preserve-pixel-size` "freezes" the panel's pixel width. **At least one panel in a group must be `preserve-relative-size`.** |
| `id` | `string \| number \| undefined` | `useId()` | Unique within parent group. **Required for stable persistence.** Also written to `data-panel` and `id`. |
| `maxSize` | `number \| string \| undefined` | `100%` | Max size. |
| `minSize` | `number \| string \| undefined` | `0%` | Min size. Collapse threshold = `minSize / 2`. |
| `onResize` | `(panelSize: PanelSize, id: string \| number \| undefined, prevPanelSize: PanelSize \| undefined) => void` | — | Fires whenever size changes. `PanelSize` includes both percentage and pixels. `prevPanelSize` is `undefined` on mount. |
| `panelRef` | `Ref<PanelImperativeHandle \| null>` | — | Imperative API ref. |
| `style` | `CSSProperties \| undefined` | — | Applied to the **nested inner div**. |

## Separator props

Type: `Omit<HTMLAttributes<HTMLDivElement>, "role" \| "tabIndex"> &` the table below. Renders as `<div data-separator data-testid="<id>" id="<id>" role="separator">` with full WAI-ARIA `separator` role attributes. Must be a **direct DOM child** of its `Group`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Custom contents (e.g. grip icon). Optional. |
| `className` | `string \| undefined` | — | CSS class. **Cannot override** `flex-grow`, `flex-shrink`. |
| `disabled` | `boolean \| undefined` | `false` | Drag interaction off. (Adjacent panels can still be resized indirectly unless they are also `disabled`.) |
| `disableDoubleClick` | `boolean` | `false` | Disables the default "double-click to reset to `defaultSize`" behavior. |
| `elementRef` | `Ref<HTMLDivElement>` | — | Ref to the root div. |
| `id` | `string \| number \| undefined` | `useId()` | Unique within parent group. Also written to `data-separator`. |
| `style` | `CSSProperties \| undefined` | — | Inline style. **Cannot override** `flex-grow`, `flex-shrink`. |

The Separator also exposes `data-separator` state attribute updated when the pointer is **near enough to be interactive** (not just `:hover`) — style with `[data-separator="hover"]` / `[data-separator="focus"]` rather than `:hover` / `:active` for the best UX. `data-disabled` is set when `disabled`. Note: a Separator is not _required_ — Panels can be resized by dragging their shared edge — but it is recommended for keyboard accessibility (WAI-ARIA window-splitter pattern).

## Imperative API

### `GroupImperativeHandle` (from `groupRef`)
- `getLayout(): { [panelId: string]: number }` — current layout, percentage values 0..100 keyed by panel id.
- `setLayout(layout: { [panelId: string]: number }): Layout` — apply a layout (returns the layout actually applied after validation).

### `PanelImperativeHandle` (from `panelRef`)
- `collapse(): void` — collapse to `collapsedSize`. No-op if not `collapsible` or already collapsed.
- `expand(): void` — expand to last non-collapsed size. No-op if not currently collapsed.
- `getSize(): { asPercentage: number; inPixels: number }` — current panel size.
- `isCollapsed(): boolean` — current collapsed state.
- `resize(size: number | string): void` — set new size; same value formats as `defaultSize`. Validation applies.

### Refs for the handles
- `useGroupRef(): RefObject<GroupImperativeHandle | null>` — use when the ref is local to one component.
- `useGroupCallbackRef(): [GroupImperativeHandle | null, Dispatch<SetStateAction<GroupImperativeHandle | null>>]` — use when the ref must be **shared** with other components, hooks, or used as an effect dependency.
- `usePanelRef()` / `usePanelCallbackRef()` — same pattern for panels.

## Hooks

### `useDefaultLayout`

```ts
useDefaultLayout({
  id: string;                  // required (preferred); legacy alias: groupId
  storage?: LayoutStorage;     // default: localStorage; sessionStorage, cookies, or custom OK
  panelIds?: string[];         // required when group contains conditionally-rendered Panels
  debounceSaveMs?: number;     // default 100ms; deprecated — only used with onLayoutChange
}): {
  defaultLayout: Layout | undefined;
  onLayoutChange: (layout: Layout) => void | undefined; // deprecated; use onLayoutChanged
  onLayoutChanged: (layout: Layout) => void | undefined;
}
```

Pass `defaultLayout` to `Group#defaultLayout` and `onLayoutChanged` to `Group#onLayoutChanged`. Use `onLayoutChange` (no debouncing) only if you need every-frame updates for some other reason.

### `useGroupRef`, `useGroupCallbackRef`, `usePanelRef`, `usePanelCallbackRef`

All four are typed convenience helpers — no behavior beyond what `useRef` / `useState` give you. They exist purely so TypeScript users don't have to repeat the imperative-handle type annotation. The callback-ref variants return a `[value, setter]` tuple usable as effect deps.

## Persistence

Default behavior: `useDefaultLayout({ id })` reads/writes `localStorage`. Layouts are keyed by `id`. Panels must have stable `id` props.

### `localStorage` (client-only)
```tsx
const { defaultLayout, onLayoutChanged } = useDefaultLayout({
  id: "unique-layout-id",
  storage: localStorage
});

<Group defaultLayout={defaultLayout} onLayoutChanged={onLayoutChanged}>
  <Panel id="left" minSize={50}>left</Panel>
  <Separator />
  <Panel id="center" minSize={50}>center</Panel>
  <Separator />
  <Panel id="right" minSize={50}>right</Panel>
</Group>
```

### Conditional panels (multiple persisted layouts)
Pass `panelIds` matching the panels currently rendered. Different `panelIds` produce different stored layouts under the same `id`:

```tsx
const { defaultLayout, onLayoutChanged } = useDefaultLayout({
  id: "unique-layout-id",
  panelIds: showLeftPanel ? ["left", "right"] : ["right"],
  storage: localStorage
});
```

Critical: `panelIds` must match the Panel ids rendered during the initial mount or the wrong (or no) layout will be restored.

### Cookie storage (SSR-safe, plain SSR)
```ts
import { type LayoutStorage } from "react-resizable-panels";

const cookieStorage: LayoutStorage = {
  getItem(key) {
    for (const cookie of document.cookie.split(";")) {
      const [name, value] = cookie.trim().split("=");
      if (name === key) return value;
    }
    return null;
  },
  setItem(key, value) {
    document.cookie = `${key}=${value}; path=/;`;
  }
};

useDefaultLayout({ id: "unique-layout-id", storage: cookieStorage });
```

Include `path=/` so layouts persist across routes.

### Next.js server components
Don't use the hook. Read the cookie on the server, pass the parsed `Layout` into a `"use client"` component, and write back from the client:

```tsx
// Server component
import type { Layout } from "react-resizable-panels";
import ClientComponent from "./ClientComponent";

export default async function Page() {
  const api = await cookies();
  const defaultLayoutString = api.get(groupId)?.value;
  const defaultLayout = defaultLayoutString
    ? (JSON.parse(defaultLayoutString) as Layout)
    : undefined;
  return <ClientComponent defaultLayout={defaultLayout} groupId={groupId} />;
}

// Client component
"use client";
import { Group, type Layout, Panel } from "react-resizable-panels";

export default function ClientComponent({ defaultLayout, groupId }: {
  defaultLayout: Layout | undefined;
  groupId: string;
}) {
  return (
    <Group
      defaultLayout={defaultLayout}
      id={groupId}
      onLayoutChange={(layout) => {
        document.cookie = `${groupId}=${JSON.stringify(layout)}; path=/;`;
      }}
    >
      <Panel id="left" minSize={25}>left</Panel>
      <Panel id="right" minSize={25}>right</Panel>
    </Group>
  );
}
```

If the storage layer is async, load the layout via Suspense. Note: the official server-component example writes from `onLayoutChange` (per-frame) — that is _not_ debounced; for production you'd switch to `onLayoutChanged` and accept a small write lag.

## Common patterns (verbatim from docs site examples)

### The basics
```tsx
<Group><Panel>left</Panel><Panel>right</Panel></Group>
<Group className="min-h-30" orientation="vertical"><Panel>top</Panel><Panel>bottom</Panel></Group>
<Group><Panel defaultSize="50%">left</Panel><Separator /><Panel>right</Panel></Group>
```

### Min/max sizes
```tsx
<Group>
  <Panel minSize={100} maxSize={200}>left</Panel>
  <Separator />
  <Panel>right</Panel>
</Group>

<Group>
  <Panel minSize="10%">left</Panel>
  <Separator />
  <Panel minSize="10%">middle</Panel>
  <Separator />
  <Panel minSize="10%">right</Panel>
</Group>
```
Reminder: numbers = pixels, strings without units = percentages.

### Collapsible panels
```tsx
// basic
<Group>
  <Panel collapsible minSize={100} />
  <Separator />
  <Panel />
</Group>

// with collapsed size (VS Code-style sidebar stub)
<Group>
  <Panel collapsible collapsedSize={35} minSize={100} />
  <Separator />
  <Panel />
</Group>

// collapsed by default
<Group>
  <Panel collapsible defaultSize="0%" minSize="10%" />
  <Separator />
  <Panel />
</Group>
```
Collapse threshold is half of `minSize`. A `Separator` is strongly recommended for collapsed-to-zero panels — without one, users have nothing to click to re-open.

### Nested groups
```tsx
<Group orientation="horizontal">
  <Panel>left</Panel>
  <Panel>
    <Group orientation="vertical">
      <Panel>top</Panel>
      <Panel>
        <Group orientation="horizontal">
          <Panel>left</Panel>
          <Panel>right</Panel>
        </Group>
      </Panel>
    </Group>
  </Panel>
  <Panel>right</Panel>
</Group>
```
Panels at group intersections can be co-resized by clicking near the corner.

### Conditional panels
```tsx
<Group>
  {hideLeftPanel || (<><Panel id="left">left panel</Panel><Separator /></>)}
  <Panel id="center">center panel</Panel>
  {hideRightPanel || (<><Separator /><Panel id="right">right panel</Panel></>)}
</Group>
```
Always specify `id` on conditional panels so saved layouts match.

### Conditional based on screen size
Use `ResizeObserver` (or a hook like `useResizeObserver`); put `defaultSize` on the conditional panel to keep total layout summing to 100%:
```tsx
const { ref, width = 0 } = useResizeObserver();
<div ref={ref}>
  <Group>
    <Panel minSize="25%">...</Panel>
    {width >= 500 && (<><Separator /><Panel defaultSize="35%">...</Panel></>)}
  </Group>
</div>
```

### Fixed-size content (non-resizable element inside a group)
Render a plain `<div>` between `Panel`s; it's treated as fixed-size content. Separators are still allowed:
```tsx
<Group>
  <Panel>left</Panel>
  <Separator />
  <div>Fixed sized element</div>
  <Separator />
  <Panel>right</Panel>
</Group>
```

### Disabled panels / separators
- 2-panel group: disabling the separator fully locks resize.
- 3+ panel group: disabling one separator only stops _direct_ resize at that boundary; adjacent panels can still be resized indirectly. Disable the panel itself to lock it fully.
- A `disabled` Panel is still resizable via its imperative `resize()` method.
- Disabling **both** a panel and its separator fully locks them.

### Group resize behavior (window resize)
```tsx
<Group>
  <Panel groupResizeBehavior="preserve-pixel-size">left</Panel>
  <Separator />
  <Panel>main</Panel>
</Group>
```
A group **must** have at least one panel without `preserve-pixel-size` (the default `preserve-relative-size`) — otherwise pixel sums can't track the group width.

### Overflow / shadows / outlines
Groups and Panels apply `overflow: auto` (Panel) and `overflow: hidden` (Group) by default, which clips drop shadows, focus outlines, tooltips, etc. To allow them to "escape":
```tsx
<Group className="overflow-visible!" />
// or
<Group style={{ overflow: "visible" }} />
```
The `!` (Tailwind `!important`) or explicit `!important` in CSS is required because the library sets these inline. **Specify an explicit width/height** on a `Group` whose overflow is `visible`. For overflowing _inside_ a panel (tooltips, popovers), prefer React portals over `overflow: visible` on the panel.

### Custom Separator styles
Use the `data-separator` attribute, not `:hover` / `:active`:
```css
[data-separator="hover"] { background: var(--accent); }
[data-separator="focus"] { outline: 2px solid var(--accent); }
[data-separator][data-disabled] { opacity: 0.4; }
```
The `data-separator` state flips when the pointer is _near enough_ to grab the separator — wider than the visible element — which feels more responsive than `:hover`. For keyboard-only focus styling, you can use `:focus-visible` (separators wire it up natively as of v4.11.0).

## Gotchas & common-questions cheat sheet

- **"Invalid panel layout" error.** All `Panel#defaultSize` values must sum to **100% of the group**. Most common cause: specifying sizes as raw numbers (= pixels) where the library expects percentages. _Numeric values are assumed to be pixels. Strings without explicit units are assumed to be percentages (0%..100%)._ Verbatim warning from the docs.
- **Vertical group not visible.** `Group` sets `height: 100%` inline. Per CSS spec, `height: 100%` is `auto` unless the parent has an explicit height. Fix: give either the `Group` or some ancestor an explicit `height` / `min-height`. Because the library's height is set as an _inline_ style, only another inline style or `!important` CSS can override it.
- **`ReferenceError: localStorage is not defined` on server.** `useDefaultLayout` defaults to `localStorage`. SSR builds blow up. Use cookie storage (see Persistence above) or the server-components pattern.
- **Conditionally rendering a Panel by screen size.** Use `ResizeObserver` not `window.innerWidth` so the panel reacts to its actual container. Put `defaultSize` on the conditional Panel to keep totals summing.
- **Panel children must be direct DOM children of the Group.** Don't wrap `<Panel>`s in a fragment-replacement `<div>` — the library walks DOM children to compute flex layout.
- **Style restrictions:** `Group` cannot override `display`, `flex-direction`, `flex-wrap`, `overflow`. `Panel.className` / `Panel.style` apply to a **nested** div (not the outer `[data-panel]`). `Separator` cannot override `flex-grow`, `flex-shrink`.
- **Persistence and ids.** Without `Panel#id`, layouts can't be restored. Without `Group#id` matching the `useDefaultLayout({ id })` value, you'll have key collisions.
- **`onLayoutChange` vs `onLayoutChanged`.** First fires every pointer-move (use sparingly); second fires once after release (use for storage writes). The v4.4.0+ docs strongly favor `onLayoutChanged`.
- **`disabled` Panel is still imperatively resizable.** `panelRef.current.resize(...)` bypasses the prop.
- **Coarse vs fine pointer hit targets.** `Group#resizeTargetMinimumSize` lets you tune drag-affordance size; library defaults are based on Apple HIG (`27px` desktop / `37px` touch).
- **`useId` fallback.** Every component falls back to `useId()` if no `id` is provided — fine for ephemeral usage, bad for persistence (the id changes per render tree).
- **React requirement:** React 18+. Polyfill `ResizeObserver` if you target old browsers.

## Implications for `SplitSurface` (step 5 of shell-system)

### Confirmed
- The original brief is correct on all three renames: **`PanelGroup` → `Group`**, **`PanelResizeHandle` → `Separator`**, **`direction` → `orientation`**. Verified in installed `.d.ts` and changelog.
- The brief's claim "percentage-based sizing" is _partially_ correct — v4 actually supports `px | % | em | rem | vh | vw`. We can still _expose_ a percentage-only API at our boundary if we want a simpler surface, but the v3-era assumption "percent only" is outdated. **Recommendation:** allow our `Pane#defaultSize` / `minSize` / `maxSize` to accept the full union (`number | string`) and pass through; the unit semantics are unambiguous (number = px, string = %).

### What SplitSurface should expose (proposed mapping)

| SplitSurface API | maps to react-resizable-panels |
| --- | --- |
| `<SplitSurface orientation="horizontal" \| "vertical">` | `<Group orientation>` |
| `<SplitSurface.Pane id minSize maxSize defaultSize collapsible collapsedSize>` | `<Panel ...>` |
| auto-rendered separators between panes | `<Separator />` inserted between consecutive Panes |
| `<SplitSurface persistId="...">` | `useDefaultLayout({ id, storage })` + `Group#defaultLayout` + `Group#onLayoutChanged` |
| `surface.collapse(paneId)`, `surface.expand(paneId)`, `surface.getLayout()`, `surface.setLayout()` | `usePanelRef`/`useGroupRef` registered per pane + forwarded via `useImperativeHandle` |
| `onLayoutChange` (settled) | `Group#onLayoutChanged` (NOT `onLayoutChange`) |
| `onPaneResize(paneId, percentage, pixels)` | `Panel#onResize` |

### What to hide / encapsulate
- The Separator component itself — auto-insert one between each pair of Panes, exposed via a single `separator` slot or `renderSeparator` prop if customization is needed. This matches our "library convention" of internal class prefixes (`shell-split-surface__separator`).
- `useDefaultLayout`'s `panelIds` parameter — derive from children at render time so consumers don't have to keep an array in sync.
- `LayoutStorage` selection — default to `localStorage`; expose `storage` prop for SSR/cookie consumers.
- The pixel-vs-percentage gotcha — at minimum, log a dev-mode warning if `defaultSize` is provided as a raw number on more than one Pane in the same group (probable footgun).
- `groupResizeBehavior` — expose at the Pane level (`<Pane preservePixelSize>`), enforce the "at least one non-pixel-preserving pane" rule at runtime in dev mode.

### What to think carefully about
- **SSR.** If we want to support server-rendered consumers (cosmos-creator does SSR), we need to accept an injected `defaultLayout`/`storage` so consumers can wire cookies on their side. The "internal `useDefaultLayout({ storage: localStorage })`" default works for client-only consumers; expose a `defaultLayout` prop + `onLayoutChange` callback for SSR.
- **Panel children must be direct DOM children of the Group.** If we wrap each `<Pane>` in our own outer `<div>` for class hooks, we **break** the library. Pass `className` straight to `Panel`'s nested div (which is where `Panel.className` lands anyway). Confirmed via `.d.ts`: `Panel#className` is "applied to nested `HTMLDivElement` to avoid styles that interfere with Flex layout."
- **Class prefix convention.** Use `Panel#className`, `Group#className`, `Separator#className` for shell-prefixed classes. `data-*` attribute modifiers can ride on the library's existing `data-panel`/`data-group`/`data-separator` attributes; we add `data-shell-pane="..."` etc. for surface-level modifiers.
- **Test ids.** Library auto-emits `data-testid` from `id`. We can let `id` flow through verbatim or wrap it with our own scheme — but it has to flow to `Panel` somehow because persistence depends on it.
- **No theme provider.** None needed; the library has no React context surface we need to wrap.
- **Imperative API surface.** Decide whether `SplitSurface` exposes a single ref with `getLayout/setLayout/collapse(id)/expand(id)/resize(id, size)`, or whether `Pane` accepts its own `ref` directly. Single-ref form is friendlier for consumers and easier to test; per-pane ref is closer to the library and lower overhead.

### Version-drift caveats (small)
The docs site shows version `4.0.8`. Installed is `4.11.1`. Everything documented works in 4.11.1. Things _added_ since 4.0.8 (and visible only in the installed `.d.ts` or the changelog) and worth being aware of when wrapping:
- `Group#onLayoutChanged` (v4.4.0) — the recommended persistence hook over `onLayoutChange`.
- `Panel#groupResizeBehavior` (v4.7.0).
- `Separator#disableDoubleClick`.
- `data-disabled` attribute on Separator (replacing `aria-disabled`, v4.7.6).
- `:focus-visible` support on Separator (v4.11.0).
- Double-click on Separator resets to `defaultSize` (v4.5.0) — exposed via `disableDoubleClick`.

None of these introduce migration friction; all are additive.

### Test surface for step 5
Suggested test coverage based on the library's gotchas:
- Renders N panes + N-1 separators with correct `data-*` attrs.
- `orientation="vertical"` requires consumer-provided height (document this; maybe assert in dev mode that the host has an explicit height).
- `defaultSize` mix-and-match across panes — assert that totals validate (no "invalid panel layout" thrown by the library).
- Persistence: `persistId` -> reads `localStorage` on mount, writes on settled (use `onLayoutChanged`).
- Collapsible: `collapsible + minSize` collapses below threshold; `collapsedSize` honored.
- Conditional panes: hide/show one pane, verify saved layouts are keyed independently via `panelIds`.
- Imperative: `getLayout()` returns `{ id: pct }` map; `setLayout()` applies; `collapse(id)` / `expand(id)` work.
- Disabled: `disabled` pane doesn't drag; disabled Separator doesn't drag; imperative still works on disabled pane.
- Style overrides: shell-prefixed `className` reaches the right div; the library's reserved styles (`display`, `flex-direction`, `overflow`) are not overridable (document, don't fight).
- SSR: `defaultLayout` prop overrides `useDefaultLayout` default; no `localStorage` access on the server path.
