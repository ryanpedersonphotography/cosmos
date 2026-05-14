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
  tools: [
    ...workspaceCatalog.tools,
    ...focusCatalog.tools,
    ...brainstormCatalog.tools,
  ],
};
