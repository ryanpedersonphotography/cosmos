import 'shell-system/tokens.css';
import 'shell-system/light.css';
import 'shell-system/themes/ocean.css';
import 'shell-system/themes/ocean-light.css';
import 'shell-system/styles/manhattan.css';
import 'shell-system/styles.css';
import 'shell-system/dockview-theme.css';
import 'dockview-react/dist/styles/dockview.css';
import './App.css';

import { useEffect, useMemo, useState } from 'react';
import {
  Shell,
  Panel,
  PanelAction,
  Toolbar,
  SplitSurface,
  DockSurface,
  AddToolMenu,
  useMode,
  useLocalStorageLayout,
  useSavedToolConfigurations,
  type DockPanelSpec,
  type ModeConfig,
} from 'shell-system';

import { FileTree } from './tools/FileTree';
import { Inspector } from './tools/Inspector';
import { Console } from './tools/Console';
import { Outline } from './tools/Outline';
import { PomodoroBusProvider, usePomodoroBus } from './PomodoroBus';
import { demoRegistry } from './catalog';

// Pre-composed registry from per-system catalogs (see catalog.tsx for the
// composeRegistries pattern; ARCHITECTURE.md §3.1 for the rationale).
const registry = demoRegistry;

const codeLayout: DockPanelSpec[] = [
  registry.makePanelSpec({ id: 'welcome', toolId: 'welcome' }),
  {
    ...registry.makePanelSpec({
      id: 'main.tsx',
      toolId: 'editor',
      configId: 'main',
    }),
    position: { referencePanel: 'welcome', direction: 'within' },
  },
  {
    ...registry.makePanelSpec({
      id: 'App.tsx',
      toolId: 'editor',
      configId: 'app',
    }),
    position: { referencePanel: 'main.tsx', direction: 'within' },
  },
];

const pomodoroLayout: DockPanelSpec[] = [
  registry.makePanelSpec({ id: 'pomodoro', toolId: 'pomodoro' }),
];

/**
 * Brainstorm mode opens the Node Map Editor preconfigured with the
 * "force-directed" preset and attached to the current story. In a real
 * app, `attachment` would be threaded from the user's current selection
 * (e.g., the open story id from a router or app store).
 */
const brainstormLayout: DockPanelSpec[] = [
  {
    ...registry.makePanelSpec({
      id: 'brainstorm-nodemap',
      toolId: 'node-map',
      configId: 'force',
    }),
    params: {
      // Override the catalog preset with a runtime-attached context. This
      // is the documented "params override wins over configId" path —
      // makePanelSpec built the baseline; we layer attachment on top.
      ...registry.resolveParams('node-map', 'force') as object,
      attachment: { kind: 'story', id: 'story-123' },
    },
  },
];

/**
 * Mode definitions that don't depend on runtime state (just Shell layouts).
 * The full `modes` map is built inside the component body so `pomodoro`'s
 * actions and lifecycle hooks can close over the React-context bus.
 */
const staticModeLayouts = {
  code: {
    shell: {
      sizes: { top: 32, left: 240, right: 280, bottom: 200, footer: 22 },
      collapsed: { top: false, left: false, right: false, bottom: false, footer: false },
    },
  },
  focus: {
    shell: {
      sizes: { top: 32, left: 0, right: 0, bottom: 0, footer: 22 },
      collapsed: { top: false, left: true, right: true, bottom: true, footer: false },
    },
  },
  pomodoro: {
    shell: {
      sizes: { top: 32, left: 0, right: 0, bottom: 0, footer: 22 },
      collapsed: { top: false, left: true, right: true, bottom: true, footer: false },
    },
  },
  brainstorm: {
    shell: {
      sizes: { top: 32, left: 0, right: 280, bottom: 0, footer: 22 },
      collapsed: { top: false, left: true, right: false, bottom: true, footer: false },
    },
  },
} as const;

const PERSIST_KEY = 'ide-demo.layout';

function ModeSwitcher() {
  const { activeMode, setActiveMode } = useMode();
  return (
    <>
      {(['code', 'focus', 'pomodoro', 'brainstorm'] as const).map((m) => (
        <Toolbar.Item
          key={m}
          active={activeMode === m}
          onClick={() => setActiveMode(m)}
        >
          {m === 'code'
            ? 'Code'
            : m === 'focus'
              ? 'Focus'
              : m === 'pomodoro'
                ? 'Pomodoro'
                : '✦ Brainstorm'}
        </Toolbar.Item>
      ))}
    </>
  );
}

function PomodoroActions() {
  const { activeMode, actions } = useMode();
  if (activeMode !== 'pomodoro') return null;
  return (
    <>
      <Toolbar.Divider />
      <Toolbar.Item onClick={() => actions.start?.()}>▶ Start</Toolbar.Item>
      <Toolbar.Item onClick={() => actions.pause?.()}>⏸ Pause</Toolbar.Item>
      <Toolbar.Item onClick={() => actions.reset?.()}>↺ Reset</Toolbar.Item>
    </>
  );
}

export function App() {
  return (
    <PomodoroBusProvider>
      <AppInner />
    </PomodoroBusProvider>
  );
}

type ColorTheme = 'default' | 'ocean';
type VisualStyle = 'default' | 'manhattan';
type ColorMode = 'dark' | 'light';

function AppInner() {
  const bus = usePomodoroBus();
  const [storedLayout, setStoredLayout] = useLocalStorageLayout(PERSIST_KEY, {
    activeMode: 'code',
    shell: staticModeLayouts.code.shell,
  });

  const [activeMode, setActiveMode] = useState<string>(
    storedLayout?.activeMode ?? 'code',
  );
  const [theme, setTheme] = useState<ColorTheme>('default');
  const [style, setStyle] = useState<VisualStyle>('default');
  const [colorMode, setColorMode] = useState<ColorMode>('dark');

  // Sync the three theming axes onto the html element. Classes compose:
  //   shell-theme-ocean shell-style-manhattan shell-light
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('shell-theme-ocean', theme === 'ocean');
    root.classList.toggle('shell-style-manhattan', style === 'manhattan');
    root.classList.toggle('shell-light', colorMode === 'light');
  }, [theme, style, colorMode]);

  const dockLayout = useMemo(() => {
    if (activeMode === 'pomodoro') return pomodoroLayout;
    if (activeMode === 'brainstorm') return brainstormLayout;
    return codeLayout;
  }, [activeMode]);

  // Saved configurations seam — surfaces alongside the catalog's built-ins
  // in the AddToolMenu. Persists under localStorage by default. `toolIds`
  // hydrates all catalog tools' saved configs on mount via a useEffect
  // (no in-render side effects).
  const catalogToolIds = useMemo(
    () => registry.listTools().map((t) => t.id),
    [],
  );
  const savedConfigs = useSavedToolConfigurations({ toolIds: catalogToolIds });

  const [pickerOpen, setPickerOpen] = useState(false);
  const [extraPanels, setExtraPanels] = useState<DockPanelSpec[]>([]);

  // Stable `modes` reference: depends only on the bus identity (stable for
  // the lifetime of the provider). All mode actions read through bus.dispatch
  // — no module-globals, no window attachments.
  const modes = useMemo<Record<string, ModeConfig>>(() => {
    const fire = (type: 'start' | 'pause' | 'reset') => {
      bus.dispatch.current?.({ type });
    };
    return {
      code: { layout: staticModeLayouts.code },
      focus: { layout: staticModeLayouts.focus },
      pomodoro: {
        layout: staticModeLayouts.pomodoro,
        actions: {
          start: () => fire('start'),
          pause: () => fire('pause'),
          reset: () => fire('reset'),
        },
        onEnter: () => fire('start'),
        onExit: () => {
          fire('pause');
          fire('reset');
        },
      },
      brainstorm: {
        layout: staticModeLayouts.brainstorm,
      },
    };
  }, [bus]);

  const handleActiveModeChange = (next: string) => {
    setActiveMode(next);
    // Reset extra (user-added) panels on mode change. Each mode's
    // DockSurface remounts with its own initialLayout — keeping the
    // accumulated extras would (a) leak forever and (b) revive panels
    // the user already closed in a previous mode session.
    setExtraPanels([]);
    // Apply the new mode's preset layout as the persisted starting point.
    // Function-updater form keeps callbacks immune to stale closures when
    // multiple updates land in the same tick.
    const preset = modes[next]?.layout ?? {};
    setStoredLayout((prev) => ({
      ...prev,
      ...preset,
      activeMode: next,
    }));
  };

  const persistedSizes = storedLayout?.shell?.sizes;
  const persistedCollapsed = storedLayout?.shell?.collapsed;

  return (
    <Shell
      defaultSizes={staticModeLayouts.code.shell.sizes}
      modes={modes}
      activeMode={activeMode}
      onActiveModeChange={handleActiveModeChange}
      sizes={persistedSizes}
      onSizesChange={(sizes) =>
        setStoredLayout((prev) => ({
          ...prev,
          shell: { ...prev?.shell, sizes },
          activeMode,
        }))
      }
      collapsed={persistedCollapsed}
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
          <Toolbar.Label>shell-system</Toolbar.Label>
          <Toolbar.Divider />
          <ModeSwitcher />
          <PomodoroActions />
          <Toolbar.Divider />
          <Toolbar.Item
            active={pickerOpen}
            onClick={() => setPickerOpen((v) => !v)}
            aria-label="Add tool"
          >
            + Add
          </Toolbar.Item>
          <Toolbar.Spacer />
          <Toolbar.Item
            active={theme === 'ocean'}
            onClick={() => setTheme(theme === 'ocean' ? 'default' : 'ocean')}
            aria-label="Toggle ocean theme"
          >
            Ocean
          </Toolbar.Item>
          <Toolbar.Item
            active={style === 'manhattan'}
            onClick={() =>
              setStyle(style === 'manhattan' ? 'default' : 'manhattan')
            }
            aria-label="Toggle manhattan style"
          >
            Manhattan
          </Toolbar.Item>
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
        <div className="ide-center-wrap">
          {/* Remount DockSurface when the mode changes so the layout reflects
              the active mode's panel set. Pomodoro / brainstorm modes
              replace editors with their own tool layouts. */}
          <DockSurface
            // Remount on mode change AND on extra-panel additions — the
            // demo uses `initialLayout` (uncontrolled) so adding panels
            // means re-mounting with the new spec list. A controlled-
            // layout flow (api.fromJSON) would avoid the remount; see
            // ARCHITECTURE.md §3.3.
            key={`${activeMode}:${extraPanels.length}`}
            tools={registry.tools}
            initialLayout={[...dockLayout, ...extraPanels]}
          />
          {pickerOpen && (
            <div className="ide-picker">
              <AddToolMenu
                label="Add a tool"
                registry={registry}
                savedConfigurations={savedConfigs.configurations}
                expandConfigurations
                onPick={({ toolId, configId }) => {
                  setExtraPanels((prev) => [
                    ...prev,
                    registry.makePanelSpec({
                      id: `${toolId}-${configId ?? 'default'}-${Date.now()}`,
                      toolId,
                      ...(configId !== undefined ? { configId } : {}),
                    }),
                  ]);
                  setPickerOpen(false);
                }}
              />
            </div>
          )}
        </div>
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
          <span className="ide-statusbar-item">mode: {activeMode}</span>
          <span className="ide-statusbar-item">
            theme: {theme} · style: {style} · {colorMode}
          </span>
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
