import * as React from 'react';
import {
  ActiveViewProvider,
  CommandRegistryProvider,
  DockSurface,
  Panel,
  Shell,
  ShellRegionToggle,
  Toaster,
  Toolbar,
  useLocalStorageLayout,
  type DockviewApi,
  type SerializedShellLayout,
} from 'shell-system';
import { registry } from './catalog';
import { CommandPalette } from './command-palette';
import { AppCommands } from './app-commands';
import {
  AppearanceSwitcher,
  appearanceClassName,
  type ModeName,
  type StyleName,
  type ThemeName,
} from './components/appearance-switcher';
import { AddToolButton } from './components/add-tool-button';
import { NotifyButton } from './components/notify-button';
import { ConfirmDeleteButton } from './components/confirm-delete-button';
import { InspectorRefreshAction } from './components/inspector-refresh-action';
import { IconsGallery } from './components/icons-gallery';

const STORAGE_KEY = 'showcase.layout.v1';

const DEFAULT_LAYOUT: SerializedShellLayout = {
  shell: {
    sizes: { top: 36, left: 220, right: 280, bottom: 140, footer: 22 },
    collapsed: { top: false, left: false, right: false, bottom: false, footer: false },
  },
};

export function App() {
  const [layout, setLayout] = useLocalStorageLayout(STORAGE_KEY, DEFAULT_LAYOUT);
  const [theme, setTheme] = React.useState<ThemeName>('default');
  const [mode, setMode] = React.useState<ModeName>('dark');
  const [style, setStyle] = React.useState<StyleName>('voyager');
  const [api, setApi] = React.useState<DockviewApi | null>(null);

  return (
    <CommandRegistryProvider>
      <ActiveViewProvider dockviewApi={api}>
        <AppCommands
          api={api}
          theme={theme}
          mode={mode}
          style={style}
          onThemeChange={setTheme}
          onModeChange={setMode}
          onStyleChange={setStyle}
        />
        <Shell
          className={appearanceClassName(theme, mode, style)}
          sizes={layout?.shell?.sizes}
          collapsed={layout?.shell?.collapsed}
          onSizesChange={(sizes) => {
            setLayout((prev) => ({ ...prev, shell: { ...prev?.shell, sizes } }));
          }}
          onCollapsedChange={(collapsed) => {
            setLayout((prev) => ({ ...prev, shell: { ...prev?.shell, collapsed } }));
          }}
        >
          <Shell.Top>
            <Toolbar>
              <Toolbar.Label>showcase</Toolbar.Label>
              <Toolbar.Spacer />
              <AppearanceSwitcher
                theme={theme}
                mode={mode}
                style={style}
                onThemeChange={setTheme}
                onModeChange={setMode}
                onStyleChange={setStyle}
              />
              <Toolbar.Divider />
              <AddToolButton registry={registry} api={api} />
              <NotifyButton />
              <ConfirmDeleteButton />
            </Toolbar>
          </Shell.Top>

          <Shell.Left>
            <Panel>
              <Panel.Header
                title="Project"
                actions={<ShellRegionToggle region="left" label="Toggle project rail" />}
              />
              <Panel.Body>
                <p style={{ margin: '0.5rem 1rem' }}>
                  Replace with your own navigation. The left rail is a Panel — its content is yours
                  to wire to a tree, search, or workspace switcher.
                </p>
              </Panel.Body>
            </Panel>
          </Shell.Left>

          <Shell.Center>
            <DockSurface
              tools={registry.tools}
              initialLayout={[registry.makePanelSpec({ id: 'welcome', toolId: 'welcome' })]}
              layout={layout?.docks?.main}
              onLayoutChange={(docksMain) => {
                setLayout((prev) => ({ ...prev, docks: { ...prev?.docks, main: docksMain } }));
              }}
              onReady={setApi}
            />
          </Shell.Center>

          <Shell.Right>
            <Panel>
              <Panel.Header
                title="Inspector"
                actions={
                  <>
                    <InspectorRefreshAction />
                    <ShellRegionToggle region="right" label="Toggle inspector rail" />
                  </>
                }
              />
              <Panel.Body>
                <IconsGallery />
              </Panel.Body>
            </Panel>
          </Shell.Right>

          <Shell.Bottom>
            <Panel>
              <Panel.Header title="Output" />
              <Panel.Body>
                <p style={{ margin: '0.5rem 1rem' }}>
                  Logs / build output / terminal would live here. Swap this Panel for the Output
                  tool in the dock if you want it dockable.
                </p>
              </Panel.Body>
            </Panel>
          </Shell.Bottom>

          <Shell.Footer>
            <Toolbar>
              <Toolbar.Label>Ready</Toolbar.Label>
              <Toolbar.Spacer />
              <Toolbar.Label>
                theme: {theme} · mode: {mode} · style: {style}
              </Toolbar.Label>
            </Toolbar>
          </Shell.Footer>
        </Shell>
        <Toaster />
        <CommandPalette />
      </ActiveViewProvider>
    </CommandRegistryProvider>
  );
}
