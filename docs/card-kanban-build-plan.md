# Multi-Phase Plan: Card → Kanban Build

## Context

Build a Trello-style kanban board from composable primitives, bottom-up. Each phase produces independently useful, Storybook-verified components. No Tailwind — uses shell-system's CSS custom property token system. No Radix/Base UI — composes shell-system's own headless hooks. Each phase is a separate PR-able unit.

---

## Phase 1 — Card Primitive (`libs/ui/card/`)

**Goal:** A compound Card component with token-based styling, no behavior.

**Create:** `libs/ui/card/` via `nx g @nx/react:library`

- Tags: `type:ui`, `scope:shared`

**Files:**

- `src/lib/card.tsx` — compound component: `Card`, `Card.Header`, `Card.Title`, `Card.Description`, `Card.Action`, `Card.Content`, `Card.Footer`, `Card.Cover`
- `src/lib/card.css` — styles consuming `--shell-*` tokens + new card tokens
- `src/lib/types.ts` — `CardProps`, `CardVariant`, `CardSize`
- `src/index.ts` — barrel exports

**Props:**

- `variant?: 'default' | 'outlined' | 'elevated'`
- `size?: 'sm' | 'default' | 'lg'`
- `interactive?: boolean` (adds hover/focus/active states)
- `selected?: boolean` (accent ring)
- `className` escape hatch
- `ref` as regular prop (React 19)

**Tokens to add** (in shell-system `tokens/foundation.json`):

- `--shell-card-radius`, `--shell-card-padding-sm/default/lg`
- `--shell-card-shadow-0/1/2` (elevation levels)
- `--shell-card-border`
- `--shell-card-hover-bg`, `--shell-card-active-bg`

**Stories:**

- Default, Outlined, Elevated variants
- Small, Default, Large sizes
- Interactive (hover/focus states)
- Selected state
- With Cover image
- With Action slot (kebab menu)
- Card grid (responsive)
- Stacked list
- Dense info card
- Empty state card

**Verify:** `pnpm nx build card && pnpm nx test card && pnpm nx build-storybook storybook-host`

**Add story discovery** to `apps/storybook-host/.storybook/main.ts`

---

## Phase 2 — Card + Shell-System Hooks (interactive stories)

**Goal:** Demonstrate Card composing with existing shell-system hooks. No new primitives — just stories proving composition.

**Stories to add** (in `libs/ui/card/src/lib/card.stories.tsx`):

- **Expandable Card** — `Card` + `useDisclosure` + `Reveal` for collapsible content sections
- **Card with Tooltip** — `Card.Action` + `useTooltip` on badges/icons
- **Card with Dialog** — click delete action → `useDialog` confirm modal
- **Card with Context Menu** — right-click card → context menu (Duplicate, Archive, Delete)
- **Selectable Card List** — click to select, multi-select with shift
- **Card with Inline Edit** — double-click title to edit, Enter to save, Escape to cancel

**No new libs** — all functionality comes from composing `@cosmos/shell-system` hooks with `@cosmos/card`.

**Verify:** `pnpm nx build-storybook storybook-host` — all interactive stories render and function.

---

## Phase 3 — Kanban Board Primitive (`libs/ui/kanban-board/`)

**Goal:** Headless kanban hook + thin styled components using `@atlaskit/pragmatic-drag-and-drop` (PDND).

**Create:** `libs/ui/kanban-board/` via `nx g @nx/react:library`

- Tags: `type:ui`, `scope:shared`
- Install: `pnpm add @atlaskit/pragmatic-drag-and-drop @atlaskit/pragmatic-drag-and-drop-hitbox @atlaskit/pragmatic-drag-and-drop-auto-scroll @atlaskit/pragmatic-drag-and-drop-live-region -w`
- **Note:** Original plan specified dnd-kit. Switched to PDND after research — typed nested droppables are first-class, no Dockview conflict, framework-agnostic (React 19), `getInitialDataForExternal` enables cross-system drops (used by React Flow node-map integration).

**Files:**

- `src/lib/types.ts` — `KanbanColumn<T>`, `KanbanItem<T>`, `UseKanbanOptions`, `UseKanbanResult`, `KanbanDropResult`
- `src/lib/use-kanban.ts` — headless hook: column state, item ordering, drag start/over/end handlers, move item between columns
- `src/lib/kanban-board.tsx` — compound component: `KanbanBoard`, `KanbanBoard.Column`, `KanbanBoard.Card` (drag-wrapped), `KanbanBoard.AddCard`
- `src/lib/kanban-board.css` — horizontal scroll columns, card gap, drop indicators
- `src/index.ts` — barrel exports

**Hook API:**

```ts
useKanban<T>({
  columns: KanbanColumn<T>[],
  onReorder?: (columnId, itemIds) => void,
  onMove?: (itemId, fromColumn, toColumn, index) => void,
  onColumnReorder?: (columnIds) => void,
})
```

**Returns:** `{ columns, activeItem, sensors, handleDragStart, handleDragOver, handleDragEnd, getRootProps, getColumnProps, getCardProps }`

**Stories:**

- Default (3 columns, sample cards)
- Drag card between columns
- Drag to reorder within column
- Add card inline
- Empty column state
- Many cards (scroll)
- Column header with count badge
- Horizontal scroll for many columns

**Verify:** `pnpm nx build kanban-board && pnpm nx test kanban-board && pnpm nx build-storybook storybook-host`

---

## Phase 4 — Kanban + Card Composition (rich stories)

**Goal:** Combine Card and KanbanBoard — the card renders inside the kanban. Prove the composition works.

**Stories** (in kanban-board or a shared story file):

- **Rich Kanban Cards** — KanbanBoard.Card renders a full Card with Header (avatar + title), Content (labels, description), Footer (assignee, due date)
- **Card with Cover in Kanban** — Cover image + content cards in columns
- **Kanban with Context Menu** — right-click card → Duplicate, Move to column, Archive
- **Kanban with Detail Sheet** — click card → right flyout Sheet shows full detail editor
- **Kanban with Tooltips** — hover badge → tooltip with label description

**Verify:** visual in Storybook, all interactions work, theme switcher renders correctly across all 20 theme/style combos.

---

## Phase 5 — Beat Board Domain Tool (`libs/tool/beat-board/`)

**Goal:** Story-specific kanban tool using the kanban-board and card primitives.

**Create:** `libs/tool/beat-board/` via `nx g @nx/react:library`

- Tags: `type:tool`, `scope:beat-board`

**Files:**

- `src/lib/types.ts` — `Beat`, `BeatColumn`, `BeatBoardParams`
- `src/lib/beat-card.tsx` — Card configured for beats (title, linked scene, POV character, status)
- `src/lib/beat-board-component.tsx` — composes `useKanban` + `KanbanBoard` + `BeatCard` + `Panel` + `Toolbar` (grouping mode switcher)
- `src/lib/beat-board-descriptor.ts` — `defineTool<BeatBoardParams>()` registration
- `src/index.ts` — exports `beatBoardTool`

**Persistence:** `useVersionedStorage` with key `cosmos.tool.beat-board.${instanceId}`

**Register** in `apps/world-builder-edition/src/app/tools.ts` — add `beatBoardTool` to the registry.

**Verify:**

- `pnpm nx build beat-board`
- Open in world-builder-edition dev server
- Add beats, drag between columns, persistence survives reload

---

## Phase 6 — Polish & Cross-Theme Verification

**Goal:** Visual QA across all theme/style combinations.

**Tasks:**

- Run Storybook, click through all 20 theme/style combos on every Card and Kanban story
- Fix any token issues (contrast, spacing, shadow visibility in light mode)
- Add `prefers-reduced-motion` support to drag animations
- Run Codex adversarial scan on the full Card + Kanban + Beat Board stack
- Update `docs/world-builder-features-inventory.md` to mark F3 (empty dropzone) and relevant card/kanban work as started

---

## Verification gate per phase

Each phase must pass before the next starts:

1. `pnpm nx build <project>` — clean
2. `pnpm nx test <project>` — all tests pass
3. `pnpm nx build-storybook storybook-host` — stories index
4. Visual check in Storybook with theme switcher — renders correctly in dark/light + all styles

## Tools used

- **nx:nx-generate** — scaffold libs
- **shell-system-expert MCP** — verify primitive contracts, find recipes
- **Storybook** — visual development + iteration
- **Codex adversarial scan** — audit each phase before proceeding
- **nx:link-workspace-packages** — wire dependencies between libs
