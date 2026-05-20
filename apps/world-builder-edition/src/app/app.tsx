import { useState } from 'react';
import {
  Shell,
  Toolbar,
  DockSurface,
  AddToolMenu,
  addDockPanel,
  makePanelSpecFromToolPick,
  useLocalStorageLayout,
  type SerializedShellLayout,
  type DockviewApi,
} from '@cosmos/shell-system';
import { tools } from './tools';

const DEFAULT_LAYOUT: SerializedShellLayout = {
  shell: {
    sizes: { top: 32, left: 220, right: 260, bottom: 0, footer: 22 },
    collapsed: {},
  },
};

let nextPanelId = 1;

export function App() {
  const [layout, setLayout] = useLocalStorageLayout(
    'cosmos.world-builder.layout',
    DEFAULT_LAYOUT,
  );
  const [dockApi, setDockApi] = useState<DockviewApi | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const dockLayout = layout?.docks?.['main'];

  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      sizes={layout?.shell?.sizes}
      collapsed={layout?.shell?.collapsed}
      onSizesChange={(sizes) =>
        setLayout((p) => ({ ...p, shell: { ...p?.shell, sizes } }))
      }
      onCollapsedChange={(collapsed) =>
        setLayout((p) => ({ ...p, shell: { ...p?.shell, collapsed } }))
      }
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>World Builder v0</Toolbar.Label>
          <Toolbar.Spacer />
          <Toolbar.Item
            onClick={() => setMenuOpen((o) => !o)}
            data-testid="open-tool-menu"
          >
            + Open...
          </Toolbar.Item>
        </Toolbar>
        {menuOpen && (
          <AddToolMenu
            registry={tools}
            onPick={(pick) => {
              setMenuOpen(false);
              if (!dockApi) return;
              const id = `panel-${Date.now()}-${nextPanelId++}`;
              const existingPanels = dockApi.panels;
              const lastPanel =
                existingPanels.length > 0
                  ? existingPanels[existingPanels.length - 1]
                  : undefined;
              const spec = makePanelSpecFromToolPick({
                registry: tools,
                pick,
                id,
                params: { instanceId: id },
                position: lastPanel
                  ? { referencePanel: lastPanel.id, direction: 'right' }
                  : undefined,
              });
              addDockPanel(dockApi, spec, { tools: tools.tools });
            }}
          />
        )}
      </Shell.Top>
      <Shell.Left>
        {/* future navigator */}
      </Shell.Left>
      <Shell.Center>
        <DockSurface
          tools={tools.tools}
          layout={dockLayout}
          initialLayout={[]}
          onLayoutChange={(dock) =>
            setLayout((p) => ({
              ...p,
              docks: { ...p?.docks, main: dock },
            }))
          }
          onReady={setDockApi}
        />
      </Shell.Center>
      <Shell.Right>
        {/* future inspector */}
      </Shell.Right>
      <Shell.Footer>
        <Toolbar>
          <Toolbar.Label>Ready</Toolbar.Label>
        </Toolbar>
      </Shell.Footer>
    </Shell>
  );
}

export default App;
