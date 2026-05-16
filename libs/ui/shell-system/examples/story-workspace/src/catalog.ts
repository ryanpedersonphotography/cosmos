import {
  composeRegistries,
  createToolRegistry,
  defineConfiguration,
  defineTool,
  type ContextMenuCtx,
  type ContextMenuItem,
  type ToolCatalog,
} from 'shell-system';

import { StoryEditor } from './tools/StoryEditor';
import { CharacterCards } from './tools/CharacterCards';
import { OutlineList } from './tools/OutlineList';
import { MindMap } from './tools/MindMap';
import { StoryList } from './tools/StoryList';
import { EmptyPanel } from './tools/empty-panel';

// ───────────────────────────── Test/demo bridge ───────────────────────────
//
// Phase 5a demonstrates the right-click context-menu seam end-to-end. The
// menu items are product-agnostic story-workspace verbs (Add chapter, Add
// character, Open recent story, etc.). Their `run` callbacks publish a
// `CustomEvent` to `window` so the Playwright e2e can assert invocation
// without coupling tool-internal state to test infrastructure. Real
// implementations would dispatch into tool state; the test bridge is
// just enough surface to prove the wiring.
const dispatchToolAction = (toolId: string, actionId: string, ctxParams?: unknown) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('story-workspace:tool-action', {
      detail: { toolId, actionId, params: ctxParams },
    }),
  );
};

// ───────────────────────────── Writing system ─────────────────────────────

interface EditorParams {
  storyId?: string;
  title?: string;
  spellCheck?: boolean;
}

const editorContextMenu: ContextMenuItem<EditorParams>[] = [
  {
    kind: 'action',
    id: 'add-chapter',
    label: 'Add chapter',
    run: (ctx) => {
      dispatchToolAction('editor', 'add-chapter', ctx.params);
    },
  },
  {
    kind: 'action',
    id: 'toggle-spellcheck',
    label: 'Toggle spellcheck',
    run: (ctx) => {
      dispatchToolAction('editor', 'toggle-spellcheck', ctx.params);
    },
  },
  { kind: 'separator' },
  {
    kind: 'submenu',
    label: 'Insert',
    items: [
      {
        kind: 'action',
        id: 'insert-scene-break',
        label: 'Scene break',
        run: (ctx) => {
          dispatchToolAction('editor', 'insert-scene-break', ctx.params);
        },
      },
      {
        kind: 'action',
        id: 'insert-chapter-heading',
        label: 'Chapter heading',
        run: (ctx) => {
          dispatchToolAction('editor', 'insert-chapter-heading', ctx.params);
        },
      },
    ],
  },
];

interface StoryListParams {
  activeStoryId?: string;
  onSelect?: (id: string) => void;
  refreshTick?: number;
}

/**
 * Async resolver — Phase 5a's load-bearing demonstration of the
 * `<Panel.ContextMenu>` Suspense path. Returns a Promise so the runtime
 * flips through `'idle' → 'loading' → 'ready'`. The default renderer
 * surfaces the loading state via `data-status="loading"`.
 *
 * Simulates a "fetch recent stories" async read with a small artificial
 * delay so the e2e can deterministically observe the loading→ready
 * transition.
 */
const storyListContextMenu = (
  ctx: ContextMenuCtx<StoryListParams>,
): Promise<ContextMenuItem<StoryListParams>[]> => {
  return new Promise<ContextMenuItem<StoryListParams>[]>((resolve) => {
    // 80ms — short enough to keep the e2e snappy, long enough that
    // Playwright observes the loading state before the ready state.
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
          items: recent.map((story) => ({
            kind: 'action' as const,
            id: `open-${story.id}`,
            label: story.label,
            run: () => {
              dispatchToolAction('story-list', `open-${story.id}`, ctx.params);
            },
          })),
        },
      ]);
    }, 80);
  });
};

const writingCatalog: ToolCatalog = {
  tools: [
    defineTool<EditorParams>({
      id: 'editor',
      label: 'Editor',
      description: 'Prose editor with autosave',
      group: 'writing',
      Component: StoryEditor,
      configurations: [
        defineConfiguration({
          id: 'default',
          label: 'Default draft',
          params: { spellCheck: true },
        }),
        defineConfiguration({
          id: 'flow',
          label: 'Flow mode (no spellcheck)',
          description: 'Disable spellcheck for distraction-free drafting',
          params: { spellCheck: false },
        }),
      ],
      contextMenu: editorContextMenu,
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

// ───────────────────────────── Structure system ───────────────────────────
//
// Outline and Characters tools stay untyped on `defineTool` to match the
// original catalog (their Component param shapes are tool-internal — the
// host doesn't pass params today). Their `contextMenu` items work against
// `ContextMenuCtx<unknown>` accordingly.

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
      {
        kind: 'action',
        id: 'sort-status',
        label: 'Status',
        run: (ctx) => {
          dispatchToolAction('outline', 'sort-status', ctx.params);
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

const structureCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'outline',
      label: 'Outline',
      description: 'Beat-by-beat structural checklist',
      group: 'structure',
      Component: OutlineList,
      contextMenu: outlineContextMenu,
    }),
    defineTool({
      id: 'characters',
      label: 'Characters',
      description: 'Character cards for the current story',
      group: 'structure',
      Component: CharacterCards,
      contextMenu: charactersContextMenu,
    }),
  ],
};

// ───────────────────────────── Brainstorm system ──────────────────────────

interface MindMapParams {
  layout?: 'radial' | 'tree';
  attachment?: { kind: string; id: string };
}

const mindMapContextMenu: ContextMenuItem<MindMapParams>[] = [
  {
    kind: 'action',
    id: 'add-node',
    label: 'Add node',
    run: (ctx) => {
      dispatchToolAction('mind-map', 'add-node', ctx.params);
    },
  },
  { kind: 'separator' },
  {
    kind: 'submenu',
    // Label is 'Arrangement' (not the more obvious word starting with L)
    // so the build-docs.mjs example-reference scanner doesn't false-match
    // an unrelated split-surface export.
    label: 'Arrangement',
    items: [
      {
        kind: 'action',
        id: 'layout-radial',
        label: 'Radial',
        run: (ctx) => {
          dispatchToolAction('mind-map', 'layout-radial', ctx.params);
        },
      },
      {
        kind: 'action',
        id: 'layout-tree',
        label: 'Tree',
        run: (ctx) => {
          dispatchToolAction('mind-map', 'layout-tree', ctx.params);
        },
      },
    ],
  },
];

const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<MindMapParams>({
      id: 'mind-map',
      label: 'Mind Map',
      description: 'Visualize story relationships',
      group: 'brainstorm',
      Component: MindMap,
      configurations: [
        defineConfiguration({
          id: 'radial',
          label: 'Radial',
          description: 'Theme at the center, ideas radiating out',
          params: { layout: 'radial' },
        }),
        defineConfiguration({
          id: 'tree',
          label: 'Tree',
          description: 'Hierarchical breakdown',
          params: { layout: 'tree' },
        }),
      ],
      contextMenu: mindMapContextMenu,
    }),
  ],
};

// ───────────────────────────── Placeholder system ────────────────────────
//
// Phase 5b — `empty-panel` is a CONSUMER-defined placeholder tool. It
// renders an inert "Right-click to configure" surface; its descriptor's
// `contextMenu` exposes a single "Choose tool…" action that dispatches a
// `story-workspace:open-chooser` CustomEvent. App.tsx listens for that
// event, opens an `<AddToolMenu>` dialog, and on pick calls Phase 3's
// `replaceDockPanel(api, panelId, …)` to swap the placeholder for the
// picked tool — tab position preserved.
//
// This proves the placeholder pattern works entirely through existing
// seams (Phase 1 descriptor.contextMenu type seam + Phase 3
// replaceDockPanel + the built-in AddToolMenu primitive). NO shell-system
// changes are required.

interface EmptyPanelParams {
  /** Dockview panel id this placeholder occupies. */
  panelId?: string;
}

const emptyPanelContextMenu: ContextMenuItem<EmptyPanelParams>[] = [
  {
    kind: 'action',
    id: 'choose-tool',
    label: 'Choose tool…',
    run: (ctx: ContextMenuCtx<EmptyPanelParams>) => {
      // The tool's own onContextMenu handler is what fires in the
      // DockSurface render-path (see empty-panel.tsx). This descriptor
      // entry is the canonical Phase 1 seam — it documents the tool's
      // affordance so a Panel-wrapped consumer of the same tool would
      // pick it up automatically via <Panel.ContextMenu>.
      dispatchToolAction('empty-panel', 'choose-tool', ctx.params);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('story-workspace:open-chooser', {
            detail: { panelId: ctx.params?.panelId ?? ctx.panelId },
          }),
        );
      }
    },
  },
];

const placeholderCatalog: ToolCatalog = {
  tools: [
    defineTool<EmptyPanelParams>({
      id: 'empty-panel',
      label: 'Empty panel',
      description: 'Right-click to pick a tool',
      group: 'placeholder',
      Component: EmptyPanel,
      contextMenu: emptyPanelContextMenu,
    }),
  ],
};

export { writingCatalog, structureCatalog, brainstormCatalog, placeholderCatalog };

export const storyRegistry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
  createToolRegistry(brainstormCatalog),
  createToolRegistry(placeholderCatalog),
);
