import {
  composeRegistries,
  createToolRegistry,
  defineConfiguration,
  defineTool,
  type ToolCatalog,
} from 'shell-system';

import { Welcome } from './tools/Welcome';
import { Editor } from './tools/Editor';
import { Pomodoro } from './tools/Pomodoro';
import { NodeMap } from './tools/NodeMap';
import { Outline } from './tools/Outline';

/**
 * Demo catalog organized as PER-SYSTEM contributions composed into one
 * registry. This is the canonical pattern documented in ARCHITECTURE.md
 * section 3.1: each "system" (workspace pack, focus pack, brainstorm pack)
 * ships its own `ToolCatalog`; the host composes them via
 * `composeRegistries`. Real apps split these into separate packages —
 * the demo keeps them as exports in this single file for clarity.
 *
 * Every tool uses `defineTool<TParams>(…)` for inferred-generic ergonomics.
 * Every configuration uses `defineConfiguration<TParams>(…)` so contributor
 * packages can ship presets in isolation without restating generics.
 */

// ───────────────────────────── Workspace system ───────────────────────────

const workspaceCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'welcome',
      label: 'Welcome',
      group: 'workspace',
      Component: Welcome,
    }),
    defineTool<{ filename: string }>({
      id: 'editor',
      label: 'Editor',
      description: 'Open a source file',
      group: 'workspace',
      Component: Editor,
      configurations: [
        defineConfiguration({
          id: 'main',
          label: 'main.tsx',
          description: 'Default entry point',
          params: { filename: 'main.tsx' },
        }),
        defineConfiguration({
          id: 'app',
          label: 'App.tsx',
          description: 'Root component',
          params: { filename: 'App.tsx' },
        }),
      ],
    }),
    /**
     * Outline tool — registered so the Outline panel in Shell.Right can wire
     * `<Panel.ContextMenu>` against a real registry descriptor. The
     * `contextMenu` declares a small action set (sync + one async resolver
     * branch via a submenu) used by the Phase 2b default renderer
     * demonstration.
     */
    defineTool({
      id: 'outline',
      label: 'Outline',
      group: 'workspace',
      Component: Outline,
      contextMenu: [
        {
          kind: 'action',
          id: 'collapse-all',
          label: 'Collapse all',
          run: () => {
            // Demo-only: real implementation would dispatch into outline state.
            console.info('[outline] collapse-all');
          },
        },
        {
          kind: 'action',
          id: 'expand-all',
          label: 'Expand all',
          run: () => {
            console.info('[outline] expand-all');
          },
        },
        { kind: 'separator' },
        {
          kind: 'submenu',
          label: 'Sort by',
          items: [
            {
              kind: 'action',
              id: 'sort-name',
              label: 'Name',
              run: () => {
                console.info('[outline] sort-name');
              },
            },
            {
              kind: 'action',
              id: 'sort-kind',
              label: 'Kind',
              run: () => {
                console.info('[outline] sort-kind');
              },
            },
          ],
        },
      ],
    }),
  ],
};

// ───────────────────────────── Focus system ───────────────────────────────

const focusCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'pomodoro',
      label: 'Pomodoro Timer',
      group: 'focus',
      Component: Pomodoro,
    }),
  ],
};

// ───────────────────────────── Brainstorm system ──────────────────────────

interface NodeMapParams {
  layout?: 'tree' | 'force' | 'grid';
  attachment?: { kind: string; id: string };
  seed?: number;
}

const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<NodeMapParams>({
      id: 'node-map',
      label: 'Node Map Editor',
      description: 'Visualize relationships',
      group: 'brainstorm',
      Component: NodeMap,
      configurations: [
        defineConfiguration<NodeMapParams>({
          id: 'hierarchical',
          label: 'Hierarchical (Tree)',
          description: 'Top-down branching layout',
          params: { layout: 'tree' },
        }),
        defineConfiguration<NodeMapParams>({
          id: 'force',
          label: 'Force-directed',
          description: 'Organic clustered placement',
          params: { layout: 'force', seed: 3 },
        }),
        defineConfiguration<NodeMapParams>({
          id: 'grid',
          label: 'Grid',
          description: 'Even rows and columns',
          params: { layout: 'grid' },
        }),
      ],
    }),
  ],
};

// Exported per-system catalogs — useful when consumers want to compose
// a subset (e.g. an integration test that only loads `focusCatalog`).
export { workspaceCatalog, focusCatalog, brainstormCatalog };

/**
 * Composed registry used by App.tsx. `composeRegistries` merges the per-
 * system catalogs; the order matters only when tool ids collide (later
 * wins).
 */
export const demoRegistry = composeRegistries(
  createToolRegistry(workspaceCatalog),
  createToolRegistry(focusCatalog),
  createToolRegistry(brainstormCatalog),
);

/**
 * Back-compat for any consumer expecting `demoCatalog` from the previous
 * single-catalog export — kept as the flat union so external test files
 * (if any) keep working.
 */
export const demoCatalog: ToolCatalog = {
  tools: [...workspaceCatalog.tools, ...focusCatalog.tools, ...brainstormCatalog.tools],
};
