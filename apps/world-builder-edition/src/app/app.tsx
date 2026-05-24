import { useEffect, useRef, useState } from 'react';
import {
  Shell,
  Toolbar,
  Panel,
  DockSurface,
  CommandRegistryProvider,
  createCommandRegistry,
  useCommandRegistry,
  useKeybinding,
  useShell,
  useLocalStorageLayout,
  type SerializedShellLayout,
  type DockviewApi,
} from '@cosmos/shell-system';
import { tools } from './tools';

import './app.css';

const DEFAULT_LAYOUT: SerializedShellLayout = {
  shell: {
    sizes: { top: 36, left: 48, right: 0, bottom: 200, footer: 22 },
    collapsed: { bottom: true, right: true },
  },
};

const emptyRegistry = createCommandRegistry({ commands: [] });

function BottomPanelCommands() {
  const { toggle } = useShell();
  const { register } = useCommandRegistry();
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;

  useEffect(() => {
    return register({
      id: 'panel.toggleBottom',
      title: 'Toggle bottom panel',
      shortcut: 'Cmd+J',
      run: () => toggleRef.current('bottom'),
    });
  }, [register]);

  useKeybinding({ key: 'Cmd+J', command: 'panel.toggleBottom' });

  return null;
}

export function App() {
  const [layout, setLayout] = useLocalStorageLayout(
    'cosmos.world-builder.layout',
    DEFAULT_LAYOUT,
  );
  const [_dockApi, setDockApi] = useState<DockviewApi | null>(null);

  const dockLayout = layout?.docks?.['main'];

  return (
    <CommandRegistryProvider initialRegistry={emptyRegistry}>
      <Shell
        className="shell-theme-default shell-mode-dark shell-style-voyager shell-animate"
        sizes={layout?.shell?.sizes}
        collapsed={layout?.shell?.collapsed}
        onSizesChange={(sizes) =>
          setLayout((p) => ({ ...p, shell: { ...p?.shell, sizes } }))
        }
        onCollapsedChange={(collapsed) =>
          setLayout((p) => ({ ...p, shell: { ...p?.shell, collapsed } }))
        }
      >
        <BottomPanelCommands />
        <Shell.Top>
          <Toolbar>
            <Toolbar.Label>World Builder v0</Toolbar.Label>
            <Toolbar.Spacer />
          </Toolbar>
        </Shell.Top>
        <Shell.Left>{/* future navigator */}</Shell.Left>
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
          <Panel tone="muted">
            <Panel.Header title="Inspector" />
            <Panel.Body>{/* future settings panel content */}</Panel.Body>
          </Panel>
        </Shell.Right>
        <Shell.Bottom>
          <Panel tone="muted">
            <Panel.Header title="Terminal" />
            <Panel.Body>
              <div
                style={{
                  padding: '8px 12px',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  opacity: 0.6,
                }}
              >
                Ready
              </div>
            </Panel.Body>
          </Panel>
        </Shell.Bottom>
        <Shell.Footer>
          <Toolbar>
            <Toolbar.Label>Ready</Toolbar.Label>
          </Toolbar>
        </Shell.Footer>
      </Shell>
    </CommandRegistryProvider>
  );
}

export default App;
