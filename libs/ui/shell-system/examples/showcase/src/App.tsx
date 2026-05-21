import * as React from 'react';
import {
  ActiveViewProvider,
  CommandRegistryProvider,
  DockSurface,
  Panel,
  Refresh,
  Shell,
  ShellRegionToggle,
  Toaster,
  Toolbar,
  replaceDockPanel,
  useLocalStorageLayout,
  useMode,
  type DockviewApi,
  type ModeConfig,
  type SerializedShellLayout,
} from 'shell-system';
import { registry } from './catalog';
import { CommandPalette } from './command-palette';
import { AppCommands } from './app-commands';
import { AppearanceSwitcher, appearanceClassName } from './components/appearance-switcher';
import { AddToolButton } from './components/add-tool-button';
import { NotifyButton } from './components/notify-button';
import { ConfirmDeleteButton } from './components/confirm-delete-button';
import { InspectorRefreshAction } from './components/inspector-refresh-action';
import { IconsGallery } from './components/icons-gallery';
import { MountPolicyDemo } from './components/mount-policy-demo';
import { useAppearance } from './appearance-storage';

const LAYOUT_KEY = 'showcase.layout.v1';

const DEFAULT_LAYOUT: SerializedShellLayout = {
  shell: {
    sizes: { top: 36, left: 220, right: 280, bottom: 200, footer: 22 },
    collapsed: { top: false, left: false, right: false, bottom: false, footer: false },
  },
};

// Shell modes — the Mode system, distinct from appearance mode.
// `focus` collapses the side rails when entered; `normal` is the
// default. Mode id is the record key; the body holds layout + actions.
const FOCUS_LAYOUT: NonNullable<ModeConfig['layout']> = {
  shell: {
    sizes: { top: 36, left: 0, right: 0, bottom: 0, footer: 22 },
    collapsed: { top: false, left: true, right: true, bottom: true, footer: false },
  },
};

const MODES: Record<string, ModeConfig> = {
  focus: { layout: FOCUS_LAYOUT },
  normal: { layout: DEFAULT_LAYOUT },
};

export function App() {
  const [layout, setLayout] = useLocalStorageLayout(LAYOUT_KEY, DEFAULT_LAYOUT);
  const [appearance, setAppearance] = useAppearance();
  const [api, setApi] = React.useState<DockviewApi | null>(null);
  const [activeMode, setActiveMode] = React.useState<string>('normal');

  const handleRefreshWelcome = React.useCallback(() => {
    if (!api) return;
    replaceDockPanel(
      api,
      'welcome',
      {
        toolId: 'welcome',
        title: 'Welcome',
        params: {
          greeting: `Welcome — refreshed at ${new Date().toLocaleTimeString()}.`,
        },
      },
      { tools: registry.tools },
    );
  }, [api]);

  return (
    <CommandRegistryProvider>
      <ActiveViewProvider dockviewApi={api}>
        <AppCommands
          api={api}
          appearance={appearance}
          onAppearanceChange={setAppearance}
          onActiveModeChange={setActiveMode}
          onRefreshWelcome={handleRefreshWelcome}
        />
        <Shell
          className={appearanceClassName(appearance.theme, appearance.mode, appearance.style)}
          sizes={layout?.shell?.sizes}
          collapsed={layout?.shell?.collapsed}
          modes={MODES}
          activeMode={activeMode}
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
                theme={appearance.theme}
                mode={appearance.mode}
                style={appearance.style}
                onThemeChange={(theme) => {
                  setAppearance((prev) => ({ ...prev, theme }));
                }}
                onModeChange={(mode) => {
                  setAppearance((prev) => ({ ...prev, mode }));
                }}
                onStyleChange={(style) => {
                  setAppearance((prev) => ({ ...prev, style }));
                }}
              />
              <Toolbar.Divider />
              <AddToolButton registry={registry} api={api} />
              <Toolbar.Item
                aria-label="Refresh Welcome panel"
                disabled={!api}
                onClick={handleRefreshWelcome}
              >
                <Refresh /> Refresh Welcome
              </Toolbar.Item>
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
              <Panel.ContextMenu registry={registry} toolId="inspector" panelId="rail-inspector">
                {(state) => <Panel.ContextMenu.Default state={state} />}
              </Panel.ContextMenu>
            </Panel>
          </Shell.Right>

          <Shell.Bottom>
            <Panel>
              <Panel.Header title="Reveal mount policies" />
              <Panel.Body>
                <MountPolicyDemo />
              </Panel.Body>
            </Panel>
          </Shell.Bottom>

          <Shell.Footer>
            <Toolbar>
              <Toolbar.Label>Ready</Toolbar.Label>
              <Toolbar.Spacer />
              <ModeReadout />
              <Toolbar.Divider />
              <Toolbar.Label>
                theme: {appearance.theme} · mode: {appearance.mode} · style: {appearance.style}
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

function ModeReadout() {
  const { activeMode } = useMode();
  return <Toolbar.Label>shell mode: {activeMode ?? 'normal'}</Toolbar.Label>;
}
