import 'shell-system/tokens.css';
import 'shell-system/styles.css';
import 'shell-system/dockview-theme.css';
import 'dockview-react/dist/styles/dockview.css';
import './App.css';

import {
  Shell,
  Panel,
  PanelAction,
  Toolbar,
  SplitSurface,
  DockSurface,
  type DockTool,
  type DockPanelSpec,
} from 'shell-system';

import { FileTree } from './tools/FileTree';
import { Inspector } from './tools/Inspector';
import { Console } from './tools/Console';
import { Outline } from './tools/Outline';
import { Editor } from './tools/Editor';
import { Welcome } from './tools/Welcome';

/**
 * Tool registry for the center DockSurface. Each tool is a leaf component
 * with ZERO shell-system imports — the host (App.tsx) decides whether the
 * tool renders inside a Panel, a SplitSurface.Pane, or a DockSurface tab.
 */
const dockTools: Record<string, DockTool<unknown>> = {
  welcome: Welcome as DockTool<unknown>,
  editor: Editor as DockTool<unknown>,
};

const initialDockLayout: DockPanelSpec[] = [
  { id: 'welcome', toolId: 'welcome', title: 'Welcome' },
  {
    id: 'main.tsx',
    toolId: 'editor',
    title: 'main.tsx',
    params: { filename: 'main.tsx' },
    position: { referencePanel: 'welcome', direction: 'within' },
  },
  {
    id: 'App.tsx',
    toolId: 'editor',
    title: 'App.tsx',
    params: { filename: 'App.tsx' },
    position: { referencePanel: 'main.tsx', direction: 'within' },
  },
];

export function App() {
  return (
    <Shell
      defaultSizes={{ top: 32, left: 240, right: 280, bottom: 200, footer: 22 }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>shell-system</Toolbar.Label>
          <Toolbar.Divider />
          <Toolbar.Item>File</Toolbar.Item>
          <Toolbar.Item>Edit</Toolbar.Item>
          <Toolbar.Item>View</Toolbar.Item>
          <Toolbar.Item>Run</Toolbar.Item>
          <Toolbar.Item>Help</Toolbar.Item>
          <Toolbar.Spacer />
          <Toolbar.Item iconOnly aria-label="Search">
            ⌕
          </Toolbar.Item>
          <Toolbar.Item iconOnly aria-label="Settings">
            ⚙
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>

      <Shell.Left>
        <Panel>
          <Panel.Header
            title="Files"
            icon={<span aria-hidden="true">📁</span>}
            actions={
              <>
                <PanelAction aria-label="New file" icon="+" />
                <PanelAction aria-label="Refresh" icon="⟳" />
              </>
            }
          />
          <Panel.Body flush>
            <FileTree />
          </Panel.Body>
        </Panel>
      </Shell.Left>

      <Shell.Center>
        <DockSurface tools={dockTools} initialLayout={initialDockLayout} />
      </Shell.Center>

      <Shell.Right>
        <SplitSurface orientation="vertical">
          <SplitSurface.Pane id="inspector" defaultSize="50%" minSize="120px">
            <Panel>
              <Panel.Header
                title="Inspector"
                icon={<span aria-hidden="true">ⓘ</span>}
              />
              <Panel.Body>
                <Inspector />
              </Panel.Body>
            </Panel>
          </SplitSurface.Pane>
          <SplitSurface.Pane id="outline" defaultSize="50%" minSize="120px">
            <Panel>
              <Panel.Header
                title="Outline"
                icon={<span aria-hidden="true">≡</span>}
              />
              <Panel.Body flush>
                <Outline />
              </Panel.Body>
            </Panel>
          </SplitSurface.Pane>
        </SplitSurface>
      </Shell.Right>

      <Shell.Bottom>
        <Panel tone="muted">
          <Panel.Header
            title="Console"
            icon={<span aria-hidden="true">▶</span>}
            actions={
              <PanelAction aria-label="Clear console" icon="⌫" />
            }
          />
          <Panel.Body flush noScroll>
            <Console />
          </Panel.Body>
        </Panel>
      </Shell.Bottom>

      <Shell.Footer>
        <div className="ide-statusbar" role="status" aria-label="Status">
          <span className="ide-statusbar-item ide-statusbar-item--ok">● Ready</span>
          <span className="ide-statusbar-item">main</span>
          <span className="ide-statusbar-item">⚑ 0 issues</span>
          <span className="ide-statusbar-spacer" />
          <span className="ide-statusbar-item">Ln 12, Col 4</span>
          <span className="ide-statusbar-item">UTF-8</span>
          <span className="ide-statusbar-item">LF</span>
          <span className="ide-statusbar-item">TypeScript</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
