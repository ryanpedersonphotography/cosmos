import 'shell-system/tokens.css';
import 'shell-system/light.css';
import 'shell-system/styles.css';
import 'shell-system/dockview-theme.css';
import 'dockview-react/dist/styles/dockview.css';
import './App.css';

import { useEffect, useMemo, useState } from 'react';
import {
  Shell,
  Panel,
  Toolbar,
  DockSurface,
  ToolHost,
  useMode,
  useLocalStorageLayout,
  type DockPanelSpec,
  type ModeConfig,
} from 'shell-system';

import { dbRegistry } from './catalog';
import type { Row } from './mock-db';

const registry = dbRegistry;
const PERSIST_KEY = 'db-explorer.layout';

const shellLayouts = {
  browse: {
    shell: {
      sizes: { top: 36, left: 200, right: 0, bottom: 0, footer: 22 },
      collapsed: { top: false, left: false, right: true, bottom: true, footer: false },
    },
  },
  query: {
    shell: {
      sizes: { top: 36, left: 200, right: 280, bottom: 0, footer: 22 },
      collapsed: { top: false, left: false, right: false, bottom: true, footer: false },
    },
  },
  schema: {
    shell: {
      sizes: { top: 36, left: 0, right: 280, bottom: 0, footer: 22 },
      collapsed: { top: false, left: true, right: false, bottom: true, footer: false },
    },
  },
} as const;

function ModeSwitcher() {
  const { activeMode, setActiveMode } = useMode();
  return (
    <>
      {(['browse', 'query', 'schema'] as const).map((m) => (
        <Toolbar.Item
          key={m}
          active={activeMode === m}
          onClick={() => setActiveMode(m)}
        >
          {m === 'browse' ? '◰ Browse' : m === 'query' ? '⌘ Query' : '⛁ Schema'}
        </Toolbar.Item>
      ))}
    </>
  );
}

export function App() {
  const [storedLayout, setStoredLayout] = useLocalStorageLayout(PERSIST_KEY, {
    activeMode: 'browse',
    shell: shellLayouts.browse.shell,
  });

  const [activeMode, setActiveMode] = useState<string>(
    storedLayout?.activeMode ?? 'browse',
  );
  const [activeTable, setActiveTable] = useState<string>('users');
  const [queryResult, setQueryResult] = useState<{
    columns: string[];
    rows: Row[];
    sql?: string;
  }>({ columns: [], rows: [] });
  const [colorMode, setColorMode] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    document.documentElement.classList.toggle('shell-light', colorMode === 'light');
  }, [colorMode]);

  const modes = useMemo<Record<string, ModeConfig>>(
    () => ({
      browse: { layout: shellLayouts.browse },
      query: { layout: shellLayouts.query },
      schema: { layout: shellLayouts.schema },
    }),
    [],
  );

  const dockLayout = useMemo<DockPanelSpec[]>(() => {
    if (activeMode === 'browse') {
      return [
        registry.makePanelSpec({
          id: 'viewer',
          toolId: 'table-viewer',
          configId: 'preview',
          params: { tableName: activeTable, limit: 12 },
          title: activeTable,
        }),
      ];
    }
    if (activeMode === 'query') {
      return [
        registry.makePanelSpec({
          id: 'editor',
          toolId: 'query-editor',
          configId: 'sample-select',
          params: {
            query: `SELECT * FROM ${activeTable} LIMIT 8;`,
            onResult: setQueryResult,
          },
          title: 'Query',
        }),
        {
          ...registry.makePanelSpec({
            id: 'results',
            toolId: 'results-grid',
            params: queryResult,
            title: 'Results',
          }),
          position: { referencePanel: 'editor', direction: 'below' },
        },
      ];
    }
    // schema
    return [
      registry.makePanelSpec({
        id: 'schema',
        toolId: 'schema-tree',
        params: { highlight: activeTable },
        title: 'Schema',
      }),
    ];
    // queryResult intentionally part of memo only when active mode is query —
    // when it changes the dock remounts via the key below, which rebuilds
    // initialLayout with the latest result.
  }, [activeMode, activeTable, queryResult]);

  const handleActiveModeChange = (next: string) => {
    setActiveMode(next);
    const preset = modes[next]?.layout ?? {};
    setStoredLayout((prev) => ({
      ...prev,
      ...preset,
      activeMode: next,
    }));
  };

  return (
    <Shell
      defaultSizes={shellLayouts.browse.shell.sizes}
      modes={modes}
      activeMode={activeMode}
      onActiveModeChange={handleActiveModeChange}
      sizes={storedLayout?.shell?.sizes}
      onSizesChange={(sizes) =>
        setStoredLayout((prev) => ({
          ...prev,
          shell: { ...prev?.shell, sizes },
          activeMode,
        }))
      }
      collapsed={storedLayout?.shell?.collapsed}
      onCollapsedChange={(collapsed) =>
        setStoredLayout((prev) => ({
          ...prev,
          shell: { ...prev?.shell, collapsed },
          activeMode,
        }))
      }
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>DB Explorer</Toolbar.Label>
          <Toolbar.Divider />
          <ModeSwitcher />
          <Toolbar.Spacer />
          <Toolbar.Item
            active={colorMode === 'light'}
            onClick={() =>
              setColorMode(colorMode === 'light' ? 'dark' : 'light')
            }
            aria-label="Toggle light mode"
          >
            {colorMode === 'light' ? '☀' : '☾'}
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>

      <Shell.Left>
        <Panel>
          <Panel.Header
            title="Tables"
            icon={<span aria-hidden="true">⛁</span>}
          />
          <Panel.Body flush>
            <ToolHost
              registry={registry}
              toolId="table-list"
              params={{ activeTable, onSelect: setActiveTable }}
            />
          </Panel.Body>
        </Panel>
      </Shell.Left>

      <Shell.Center>
        <DockSurface
          // Re-key when activeMode or activeTable changes so initialLayout
          // re-applies. queryResult is bundled into the dock by reference
          // in query mode; the results-grid receives fresh params on each
          // remount triggered by the user's run-button click + state update.
          key={`${activeMode}:${activeTable}:${queryResult.rows.length}`}
          tools={registry.tools}
          initialLayout={dockLayout}
        />
      </Shell.Center>

      <Shell.Right>
        <Panel>
          <Panel.Header title="Schema" icon={<span aria-hidden="true">≡</span>} />
          <Panel.Body flush>
            <ToolHost
              registry={registry}
              toolId="schema-tree"
              params={{ highlight: activeTable }}
            />
          </Panel.Body>
        </Panel>
      </Shell.Right>

      <Shell.Footer>
        <div className="db-statusbar" role="status" aria-label="Status">
          <span className="db-status-item">mode: {activeMode}</span>
          <span className="db-status-item">table: {activeTable}</span>
          <span className="db-status-spacer" />
          <span className="db-status-item">⛁ shell-system POC: db-explorer</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
