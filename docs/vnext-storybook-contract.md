# vNext Storybook Contract

**Status:** Normative spec — governs all vNext component rebuilds.
**Last updated:** 2026-05-24

This document defines the Storybook contract for the Cosmos shell system, tool wrappers, fixtures, failure states, and composition stories. A component family is not considered vNext-ready until its Storybook coverage meets the requirements below.

---

## 1. Wrapper map

Vendor runtime APIs must stay behind our wrappers. App code consumes our primitives, not third-party primitives directly. Storybook stories target our public wrapper contracts.

| Cosmos wrapper | Wraps | Location | Category |
|---|---|---|---|
| `DockSurface` | dockview-react | `libs/ui/shell-system/src/dock-surface/` | Shell |
| `SplitSurface` | react-resizable-panels | `libs/ui/shell-system/src/split-surface/` | Shell |
| `Splitter` | react-resizable-layout | `libs/ui/shell-system/src/splitter/` | Shell |
| `NodeMapComponent` | @xyflow/react | `libs/tool/node-map/` | Tool |
| `ProseEditorComponent` | @tiptap/* | `libs/tool/prose-editor/` | Tool |
| `KanbanBoard` | @atlaskit/pragmatic-drag-and-drop | `libs/ui/kanban-board/` | Tool |
| `MarkdownPreviewComponent` | react-markdown | `libs/tool/markdown-preview/` | Tool |
| Token CSS | style-dictionary | `libs/ui/shell-system/tokens/` → `src/tokens/` | Foundation |

### Architectural rule

- Vendor imports (`dockview-react`, `@xyflow/react`, `@tiptap/*`, `@atlaskit/pragmatic-drag-and-drop`, `react-markdown`, `react-resizable-panels`, `react-resizable-layout`) must appear **only inside their wrapper lib**, never in app code or other libs.
- Stories test **our contract**, not the vendor API.
- If a vendor library is replaced, only the wrapper changes. Consumers and stories stay the same.

---

## 2. Story categories and sidebar hierarchy

```
Foundations/
  Tokens/Color
  Tokens/Spacing
  Tokens/Typography
  Themes/Dark
  Themes/Light
  Themes/Matrix
  Themes/Surface Matrix

Primitives vNext/
  Shell System/
    DockSurface
    SplitSurface
    Splitter
    Panel
    Toolbar
    Dialog
    Tooltip
    Toast
    Disclosure
    Icons
    AddToolMenu
    Commands
    Keybindings

Tools vNext/
  NodeMap
  ProseEditor
  KanbanBoard
  MarkdownPreview
  BeatBoard
  CommandConsole

Compositions vNext/
  Workbench with NodeMap
  Workbench with ProseEditor
  Workbench with KanbanBoard
  Workbench with MarkdownPreview
  Mixed multi-panel workbench
```

---

## 3. Fixture pattern

Each shell/tool family must have a `fixtures.ts` (or equivalent) that exports canonical mock data. Stories import from fixtures instead of inlining large mocks.

```
libs/tool/node-map/src/lib/
  node-map-component.tsx
  node-map.stories.tsx
  node-map.fixtures.ts        ← canonical test nodes, edges, layouts

libs/ui/shell-system/src/dock-surface/
  dock-surface.tsx
  dock-surface.stories.tsx
  dock-surface.fixtures.ts    ← mock panel registries, saved layouts, corrupt layouts
```

Fixture rules:
- Fixtures contain deterministic data — no `Math.random()`, `Date.now()`, or unstable IDs.
- Fixtures are importable by Storybook stories, Vitest tests, and Playwright tests.
- Each fixture is named for its scenario: `emptyGraph`, `smallGraph`, `largeGraph`, `corruptLayout`.

---

## 4. Required shell stories

### DockSurface

| Story | What it proves |
|---|---|
| Empty | No panels mounted — empty workspace state |
| DefaultWorkbench | Standard layout with 2-3 panels via `addDockPanel()` |
| RestoredLayout | Layout deserialized from saved state |
| CorruptLayoutFallback | Invalid/corrupt saved layout gracefully recovers |
| FloatingPanel | Panel popped out into floating mode |
| NarrowViewport | Layout behavior at small screen widths |
| Themed | Representative theme/mode/style combinations applied correctly via Storybook globals |

### SplitSurface

| Story | What it proves |
|---|---|
| Horizontal | Basic horizontal two-pane split |
| Vertical | Basic vertical two-pane split |
| Nested | Vertical split inside a horizontal split |
| Constrained | Min/max size constraints enforced |
| CollapsedPanel | Side panel collapsed to zero |
| PersistedLayout | Layout state survives reload |

### Splitter

| Story | What it proves |
|---|---|
| Default | Local two-pane affordance with drag handle |
| MinMax | Drag constrained to min/max bounds |
| Collapsed | One pane collapsed |
| HandleStates | Handle hover/active/focus visual states |

---

## 5. Required tool stories

### NodeMap

| Story | What it proves |
|---|---|
| Empty | No nodes — empty canvas with palette |
| SmallGraph | 3-5 entity nodes with edges |
| SelectedNode | Node selected, selection ring visible |
| Readonly | Interaction disabled, nodes not draggable |
| LargeGraph | 50+ nodes — performance and viewport behavior |
| ErrorNode | Node with invalid data — error state rendering |

### ProseEditor

| Story | What it proves |
|---|---|
| EmptyDocument | Blank document with placeholder |
| LongDocument | Multi-page content, scroll behavior |
| Readonly | Editor in non-editable mode |
| InvalidContentRecovery | Corrupt/invalid document content handled gracefully |
| ToolbarOverflow | Toolbar at narrow width, overflow handling |
| SelectionStates | Text selection, cursor position, formatting active states |

### KanbanBoard

| Story | What it proves |
|---|---|
| EmptyBoard | No cards — empty columns with drop targets |
| ManyColumns | 5+ columns, horizontal scroll |
| DragVisualState | Card mid-drag with drop indicator |
| InvalidDropTarget | Card over a rejected drop zone |
| Readonly | Board without drag-and-drop enabled |
| KeyboardReorder | Cards reorderable via keyboard |

### MarkdownPreview

| Story | What it proves |
|---|---|
| BasicMarkdown | Headings, paragraphs, lists, links |
| CodeAndTables | Fenced code blocks, tables render correctly |
| LongContent | Extended content, scroll behavior |
| UnsafeHTML | HTML injection handled safely |
| Empty | No content — empty state |
| Themed | Token typography and spacing applied |

### BeatBoard

| Story | What it proves |
|---|---|
| Default | Board with beats across statuses |
| PrePopulated | Multiple columns filled with varied beat data |
| Empty | No beats — empty board state |
| AddBeat | Dialog for creating a new beat |

### CommandConsole

| Story | What it proves |
|---|---|
| Default | Empty console with prompt |
| WithCommands | Pre-registered commands, autocomplete |
| OutputHistory | Console with mixed input/output/error entries |
| ErrorState | Command execution failure rendering |

---

## 6. Composition stories

These prove that tools survive inside the real shell. Each mounts real tool components inside a real DockSurface/SplitSurface.

| Story | What it proves |
|---|---|
| Workbench with NodeMap | DockSurface + NodeMap panel — layout, theme, resize |
| Workbench with ProseEditor | DockSurface + ProseEditor panel — editor inside dock tab |
| Workbench with KanbanBoard | DockSurface + KanbanBoard panel — drag-and-drop inside dock |
| Workbench with MarkdownPreview | DockSurface + MarkdownPreview panel — render inside dock |
| Mixed multi-panel workbench | Multiple tools in tabs/splits — real workspace scenario |
| Shell + SplitSurface + Tools | Full shell with split layout and tool panels |

---

## 7. vNext readiness checklist

A component family is **not considered vNext-ready** until:

- [ ] Wrapper exists with vendor API fully encapsulated
- [ ] `fixtures.ts` provides canonical mock data for all scenarios
- [ ] Stories cover: **default, empty, loading, error, readonly/disabled** (where applicable)
- [ ] Stories cover: **themed** (dark/light via globals, representative combinations)
- [ ] Stories cover: **pseudo-states** for interactive chrome (hover/focus/active/disabled)
- [ ] Stories cover: **composition** (tool inside shell surface)
- [ ] Public props have JSDoc with `@summary`
- [ ] Stories have `parameters.docs.description.story` explaining *why*
- [ ] Args/argTypes exist for meaningful controls
- [ ] Play functions cover interaction, keyboard, and focus behavior
- [ ] A11y addon checks axe-core violations on every story
- [ ] Play functions assert keyboard/focus/ARIA behavior that axe-core cannot fully prove
- [ ] `parameters.cosmos.status` set to `stable` or `candidate`
- [ ] Tagged according to lifecycle:
  - `candidate` stories are included in review manifests
  - `stable` stories are included in CI visual/component test gates
- [ ] MDX docs page with problem statement, usage guidance, related components
- [ ] Build, Vitest, and manifest verification pass
- [ ] Storybook uses the same generated token CSS as the app (`preset.css`)

---

## 8. SplitSurface vs Splitter rule

Two resizing libraries exist for distinct purposes:

| Primitive | Library | Use when |
|---|---|---|
| `SplitSurface` | react-resizable-panels | 2+ panels, nested splits, structural shell layout, sizes persisted |
| `Splitter` | react-resizable-layout | Exactly 2 panes, local tool affordance, lightweight/headless, no nesting |

Do not use both interchangeably. `SplitSurface` is workspace infrastructure. `Splitter` is a local tool-level control.

---

## 9. Theme selector contract

### Current runtime selectors

```
theme -> .shell-theme-<name>      (default, ocean)
mode  -> .shell-mode-<light|dark>
style -> .shell-style-<name>      (voyager, nautilus, meadow, lantern, observatory)
```

Storybook must apply the same class contract as the app runtime. Do not introduce Storybook-only data attributes for theming unless the app runtime also adopts them.

### Independent axes

Theme, mode, and style are three independent Storybook globals. They are NOT modeled as flat combinations (`default-dark`, `ocean-light`). The decorator composes the class string from all three:

```ts
className={`shell-theme-${theme} shell-mode-${mode} shell-style-${style}`}
```

### Story-level global pinning

Stories may pin theme/mode/style when a state only makes sense in one combination:

```ts
export const OceanDarkWorkbench: Story = {
  globals: { theme: 'ocean', mode: 'dark', style: 'voyager' },
};
```

Use sparingly — Storybook disables the toolbar control for globals pinned at the story level.

### Future migration candidate

Evaluate replacing class selectors with data attributes:

```
.shell-theme-ocean.shell-mode-dark  ->  [data-theme="ocean"][data-mode="dark"]
```

This is a runtime/token pipeline migration, not a Storybook-only change. It requires Style Dictionary output changes, Shell component updates, and app runtime class application updates. Do not bundle with Storybook work.

---

## 10. Token consumption rules

- All shell and tool components consume `--shell-*` CSS custom properties from Style Dictionary output.
- Token CSS is loaded via `import '@cosmos/shell-system/preset.css'` — this bundles foundation + all themes + all styles.
- No hex/rgb/hsl color literals in component code — use `--shell-*` variables.
- Token regeneration: `pnpm tokens` from repo root.

### Token layers

| Layer | What it contains | Consumed by |
|---|---|---|
| Raw palette tokens | `--shell-bg-0`, `--shell-fg` (HSL channels) | Semantic aliases only |
| Semantic aliases | `--shell-bg-0-color`, `--shell-fg-color` (resolved HSL) | Components |
| Component tokens | `--shell-panel-radius`, `--shell-toolbar-height` | Component CSS |

**Rule:** Components consume semantic tokens only. Components must not consume raw palette tokens directly.

### Vendor bridge rule

Shell/tool vendor adapters must map vendor CSS variables to semantic system tokens. Each vendor library has its own CSS variable surface — bridge it to `--shell-*` tokens, do not let vendor theme variables leak into component code.

Example:
```css
.dockview-theme-system {
  --dv-tabs-and-actions-container-background-color: var(--shell-bg-2-color);
  --dv-activegroup-visiblepanel-tab-color: var(--shell-fg-color);
}
```

---

## 11. Theme matrix stories

Do not duplicate every component story across every theme combination. Instead, create dedicated matrix stories that render a component across the full theme grid.

### Required matrix stories

| Story | Location | What it covers |
|---|---|---|
| Theme Matrix | `Foundations/Themes/Matrix` | All theme x mode combinations with surface/text/border samples |
| Surface Matrix | `Foundations/Themes/Surface Matrix` | Shell surface hierarchy (bg-0 through bg-4) across themes |
| Shell Theme Matrix | `Primitives vNext/Shell System/DockSurface/Theme Matrix` | DockSurface rendered in all theme x mode combinations |
| Workbench Theme Matrix | `Compositions vNext/Workbench/Theme Matrix` | Full workbench with tool panels across themes |

### Matrix story pattern

```tsx
const themes = ['default', 'ocean'] as const;
const modes = ['dark', 'light'] as const;

function ThemeMatrix({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${modes.length}, 1fr)`, gap: 16 }}>
      {themes.flatMap((theme) =>
        modes.map((mode) => (
          <section
            key={`${theme}-${mode}`}
            className={`shell-theme-${theme} shell-mode-${mode} shell-style-voyager`}
            style={{
              background: 'var(--shell-bg-0-color)',
              color: 'var(--shell-fg-color)',
              borderRadius: 8,
              padding: 16,
            }}
          >
            <header style={{ fontSize: 12, opacity: 0.6, marginBottom: 8 }}>
              {theme} / {mode}
            </header>
            {children}
          </section>
        ))
      )}
    </div>
  );
}
```

### Visual testing rule

Do not snapshot every `theme x style x mode x component` combination. That produces an unmaintainable matrix.

- **Full matrix:** Foundations and load-bearing shell compositions only.
- **Representative combinations:** Normal component stories. Pick 2-3 representative combos (e.g., default-dark, ocean-light).
- **Pinned stories:** Only when a specific combination reveals a unique visual state.
- **Visual snapshots** should target canonical stories and matrix stories, not every args permutation.

Matrix stories cover all `theme x mode` combinations using the default style unless otherwise stated. Full `theme x mode x style` matrices are reserved for Foundations only, and only when validating style recipes themselves.

---

## 12. Pseudo-state coverage

Interactive shell chrome (tabs, resize handles, toolbar buttons, focus rings, drag affordances) must have visual coverage for pseudo-states: `:hover`, `:focus`, `:active`, `:disabled`.

Use `storybook-addon-pseudo-states` to force pseudo-states in stories without requiring real user interaction. This is especially important for:

- Panel tab hover/active states
- Resize handle grab cursor states
- Toolbar button focus rings
- Drag-and-drop affordance indicators
- Dialog backdrop/focus-trap states

Play functions test behavior. Pseudo-state stories test appearance.

---

## 13. Known Storybook limits

Storybook stories document and test render states, keyboard flows, focus behavior, and scripted interactions.

Full confidence for complex pointer workflows belongs in Playwright:
- Dock panel drag/drop between groups
- Floating/popup window behavior
- Kanban drag/reorder/drop persistence
- Resize persistence across browser reloads
- Multi-window/popout scenarios

---

## 14. Required Storybook capabilities

| Capability | Mechanism |
|---|---|
| Theme/mode/style switching | Storybook globals + custom decorator (source of truth) |
| Accessibility scanning | `@storybook/addon-a11y` |
| Component/interaction test execution | `@storybook/addon-vitest` (Vite-based Storybook projects) |
| Forced pseudo-state visuals | `storybook-addon-pseudo-states` |
| Visual regression testing | `@chromatic-com/storybook` or equivalent |
| AI-assisted story/docs access | `@storybook/addon-mcp` + `@storybook/addon-docs` — preview capability, React-only |
| API mocking | `msw-storybook-addon` |

`@storybook/addon-themes` may be used alongside the custom decorator if it simplifies a single-axis case, but the globals-based decorator remains the source of truth for multi-axis theming.

`@storybook/addon-mcp` is allowed for AI-assisted story generation, docs access, and component discovery, but it is treated as preview infrastructure and must not be required for CI correctness.

If a package cannot run under the Vite Storybook test project, it must provide an equivalent component-test path.

MSW setup must include the service worker in Storybook static assets (`staticDirs`) and expose scenario handlers through story `parameters.msw`.
