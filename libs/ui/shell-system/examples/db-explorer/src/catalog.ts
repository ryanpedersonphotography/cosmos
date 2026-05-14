import {
  composeRegistries,
  createToolRegistry,
  defineConfiguration,
  defineTool,
  type ToolCatalog,
} from 'shell-system';

import { TableList } from './tools/TableList';
import { TableViewer } from './tools/TableViewer';
import { QueryEditor } from './tools/QueryEditor';
import { ResultsGrid } from './tools/ResultsGrid';
import { SchemaTree } from './tools/SchemaTree';
import type { Row } from './mock-db';

/**
 * Three per-system catalogs composed together. Each ships its own
 * "system" worth of tools — in a real plugin app these live in
 * separate npm packages and the host composes at boot.
 */

// ───────────────────────────── Browse system ──────────────────────────────

const browseCatalog: ToolCatalog = {
  tools: [
    defineTool<{ activeTable?: string; onSelect?: (t: string) => void }>({
      id: 'table-list',
      label: 'Tables',
      group: 'browse',
      Component: TableList,
    }),
    defineTool<{ tableName?: string; limit?: number }>({
      id: 'table-viewer',
      label: 'Table Viewer',
      description: 'Inspect rows of a single table',
      group: 'browse',
      Component: TableViewer,
      configurations: [
        defineConfiguration({
          id: 'preview',
          label: '12-row preview',
          params: { limit: 12 },
        }),
        defineConfiguration({
          id: 'wide',
          label: '50-row scan',
          params: { limit: 50 },
        }),
      ],
    }),
  ],
};

// ───────────────────────────── Query system ───────────────────────────────

const queryCatalog: ToolCatalog = {
  tools: [
    defineTool<{
      query?: string;
      autoRun?: boolean;
      onResult?: (r: { columns: string[]; rows: Row[]; sql: string }) => void;
    }>({
      id: 'query-editor',
      label: 'Query Editor',
      description: 'Write and run SQL',
      group: 'query',
      Component: QueryEditor,
      configurations: [
        defineConfiguration({
          id: 'blank',
          label: 'Blank',
          params: { query: '-- type SQL here\n' },
        }),
        defineConfiguration({
          id: 'sample-select',
          label: 'SELECT * FROM users',
          params: { query: 'SELECT * FROM users;' },
        }),
        defineConfiguration({
          id: 'sample-join',
          label: 'JOIN users + orders',
          params: {
            query:
              'SELECT users.email, orders.total_cents\nFROM orders\nJOIN users ON users.id = orders.user_id\nLIMIT 8;',
          },
        }),
      ],
    }),
    defineTool<{ columns?: string[]; rows?: Row[]; sql?: string }>({
      id: 'results-grid',
      label: 'Results',
      group: 'query',
      Component: ResultsGrid,
    }),
  ],
};

// ───────────────────────────── Schema system ──────────────────────────────

const schemaCatalog: ToolCatalog = {
  tools: [
    defineTool<{ highlight?: string }>({
      id: 'schema-tree',
      label: 'Schema',
      description: 'Tables, columns, keys, foreign keys',
      group: 'schema',
      Component: SchemaTree,
    }),
  ],
};

export { browseCatalog, queryCatalog, schemaCatalog };

export const dbRegistry = composeRegistries(
  createToolRegistry(browseCatalog),
  createToolRegistry(queryCatalog),
  createToolRegistry(schemaCatalog),
);
