import * as React from 'react';
import {
  Shell,
  Panel,
  Toolbar,
  composeRegistries,
  createToolRegistry,
  defineTool,
  type ContextMenuCtx,
  type ContextMenuItem,
  type ToolCatalog,
} from 'shell-system';

const dispatchToolAction = (toolId: string, actionId: string, params?: unknown) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('story-workspace:tool-action', { detail: { toolId, actionId, params } }),
  );
};

function OutlineList() {
  return <div>outline contents</div>;
}
function CharacterCards() {
  return <div>characters</div>;
}
function StoryList() {
  return <div>stories</div>;
}

const outlineContextMenu: ContextMenuItem[] = [
  {
    kind: 'action',
    id: 'add-beat',
    label: 'Add beat',
    run: (ctx) => {
      dispatchToolAction('outline', 'add-beat', ctx.params);
    },
  },
  {
    kind: 'action',
    id: 'mark-all-done',
    label: 'Mark all done',
    run: (ctx) => {
      dispatchToolAction('outline', 'mark-all-done', ctx.params);
    },
  },
  { kind: 'separator' },
  {
    kind: 'submenu',
    label: 'Sort by',
    items: [
      {
        kind: 'action',
        id: 'sort-act',
        label: 'Act',
        run: (ctx) => {
          dispatchToolAction('outline', 'sort-act', ctx.params);
        },
      },
    ],
  },
];

const charactersContextMenu: ContextMenuItem[] = [
  {
    kind: 'action',
    id: 'add-character',
    label: 'Add character',
    run: (ctx) => {
      dispatchToolAction('characters', 'add-character', ctx.params);
    },
  },
  {
    kind: 'action',
    id: 'import-from-outline',
    label: 'Import from outline',
    run: (ctx) => {
      dispatchToolAction('characters', 'import-from-outline', ctx.params);
    },
  },
];

interface StoryListParams {
  refreshTick?: number;
}

// Async resolver — Promise-returning context menu. Exercises the
// `<Panel.ContextMenu>` Suspense + `useEffect`-driven settle path inside ONE
// Suspense boundary (no `use(promise)` — see config non-negotiable #3).
const storyListContextMenu = (
  ctx: ContextMenuCtx<StoryListParams>,
): Promise<ContextMenuItem<StoryListParams>[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      const recent = [
        { id: 'lab-notebook', label: 'The Lab Notebook' },
        { id: 'gilded-cage', label: 'The Gilded Cage' },
        { id: 'long-way-home', label: 'The Long Way Home' },
      ];
      resolve([
        {
          kind: 'action',
          id: 'new-story',
          label: 'New story',
          run: () => {
            dispatchToolAction('story-list', 'new-story', ctx.params);
          },
        },
        { kind: 'separator' },
        {
          kind: 'submenu',
          label: 'Recent stories',
          items: recent.map((s) => ({
            kind: 'action' as const,
            id: `open-${s.id}`,
            label: s.label,
            run: () => {
              dispatchToolAction('story-list', `open-${s.id}`, ctx.params);
            },
          })),
        },
      ]);
    }, 80);
  });

const catalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'outline',
      label: 'Outline',
      group: 'structure',
      Component: OutlineList,
      contextMenu: outlineContextMenu,
    }),
    defineTool({
      id: 'characters',
      label: 'Characters',
      group: 'structure',
      Component: CharacterCards,
      contextMenu: charactersContextMenu,
    }),
    defineTool<StoryListParams>({
      id: 'story-list',
      label: 'Stories',
      group: 'writing',
      Component: StoryList,
      contextMenu: storyListContextMenu,
    }),
  ],
};
const registry = composeRegistries(createToolRegistry(catalog));

// `/context-menu-async` — Outline + Characters + Stories panels with per-tool
// contextMenu descriptors (sync + async). Mode toggle uncollapses right +
// bottom on Review so the spec's `bootInReviewMode` helper surfaces all
// three panels. Hosts `context-menu.spec.ts` (Phase 1.2).
export function ContextMenuAsyncRoute() {
  const [mode, setMode] = React.useState<'draft' | 'review'>('draft');
  const sizes =
    mode === 'review'
      ? { top: 36, left: 220, right: 260, bottom: 160, footer: 0 }
      : { top: 36, left: 220, right: 0, bottom: 0, footer: 0 };
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={sizes}
      sizes={sizes}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Item
            active={mode === 'draft'}
            onClick={() => {
              setMode('draft');
            }}
          >
            ✎ Draft
          </Toolbar.Item>
          <Toolbar.Item
            active={mode === 'review'}
            onClick={() => {
              setMode('review');
            }}
          >
            ✓ Review
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>
      <Shell.Left>
        <Panel data-testid="story-list-panel">
          <Panel.Header title="Stories" />
          <Panel.Body>
            <StoryList />
          </Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="story-list" panelId="story-list-panel">
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Left>
      <Shell.Center>
        <div>context-menu-async harness</div>
      </Shell.Center>
      <Shell.Right>
        <Panel data-testid="outline-panel">
          <Panel.Header title="Outline" />
          <Panel.Body>
            <OutlineList />
          </Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="outline" panelId="outline-panel">
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Right>
      <Shell.Bottom>
        <Panel data-testid="characters-panel">
          <Panel.Header title="Characters" />
          <Panel.Body>
            <CharacterCards />
          </Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="characters" panelId="characters-panel">
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Bottom>
    </Shell>
  );
}
