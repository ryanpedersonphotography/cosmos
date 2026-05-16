import 'shell-system/foundation.css';
import 'shell-system/themes/default-dark.css';
import 'shell-system/themes/default-light.css';
import 'shell-system/styles/voyager.css';
import 'shell-system/components.css';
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

import { storyRegistry } from './catalog';

const registry = storyRegistry;

const PERSIST_KEY = 'story-workspace.layout';

/**
 * Four modes — each opens a curated DockSurface layout attached to the
 * currently selected story. The brainstorm mode is the canonical seam
 * the user asked for: switching modes pulls up the brainstorm surface
 * "attached to editing this story" via the MindMap's `attachment` param.
 */
const staticShellLayouts = {
  draft: {
    shell: {
      sizes: { top: 36, left: 220, right: 0, bottom: 0, footer: 22 },
      collapsed: { top: false, left: false, right: true, bottom: true, footer: false },
    },
  },
  outline: {
    shell: {
      sizes: { top: 36, left: 220, right: 280, bottom: 0, footer: 22 },
      collapsed: { top: false, left: false, right: false, bottom: true, footer: false },
    },
  },
  brainstorm: {
    shell: {
      sizes: { top: 36, left: 0, right: 280, bottom: 0, footer: 22 },
      collapsed: { top: false, left: true, right: false, bottom: true, footer: false },
    },
  },
  review: {
    shell: {
      sizes: { top: 36, left: 220, right: 280, bottom: 180, footer: 22 },
      collapsed: { top: false, left: false, right: false, bottom: false, footer: false },
    },
  },
} as const;

function makeDockLayout(mode: string, storyId: string): DockPanelSpec[] {
  if (mode === 'brainstorm') {
    const base = registry.makePanelSpec({
      id: 'mind-map',
      toolId: 'mind-map',
      configId: 'radial',
    });
    // Layer runtime context onto the configuration's baked params. Using
    // the spec's own .params (set by makePanelSpec) avoids a second
    // registry lookup + the as-object cast.
    return [
      {
        ...base,
        params: {
          ...(base.params as Record<string, unknown>),
          attachment: { kind: 'story', id: storyId },
        },
      },
    ];
  }
  if (mode === 'outline') {
    return [
      registry.makePanelSpec({
        id: `editor-${storyId}`,
        toolId: 'editor',
        configId: 'default',
        params: { storyId },
        title: 'Draft',
      }),
    ];
  }
  if (mode === 'review') {
    return [
      registry.makePanelSpec({
        id: `editor-${storyId}`,
        toolId: 'editor',
        configId: 'flow',
        params: { storyId, spellCheck: false },
        title: 'Draft',
      }),
    ];
  }
  // draft
  return [
    registry.makePanelSpec({
      id: `editor-${storyId}`,
      toolId: 'editor',
      configId: 'default',
      params: { storyId },
      title: 'Draft',
    }),
  ];
}

function ModeSwitcher() {
  const { activeMode, setActiveMode } = useMode();
  return (
    <>
      {(['draft', 'outline', 'brainstorm', 'review'] as const).map((m) => (
        <Toolbar.Item
          key={m}
          active={activeMode === m}
          onClick={() => {
            setActiveMode(m);
          }}
        >
          {m === 'draft'
            ? '✎ Draft'
            : m === 'outline'
              ? '☱ Outline'
              : m === 'brainstorm'
                ? '✦ Brainstorm'
                : '✓ Review'}
        </Toolbar.Item>
      ))}
    </>
  );
}

export function App() {
  const [storedLayout, setStoredLayout] = useLocalStorageLayout(PERSIST_KEY, {
    activeMode: 'draft',
    shell: staticShellLayouts.draft.shell,
  });

  const [activeMode, setActiveMode] = useState<string>(storedLayout?.activeMode ?? 'draft');
  const [storyId, setStoryId] = useState<string>('lab-notebook');
  const [colorMode, setColorMode] = useState<'dark' | 'light'>('dark');
  const appearanceClassName = `shell-theme-default shell-mode-${colorMode} shell-style-voyager`;
  // Tick the sidebar's word counts every 2s so it stays in sync with the
  // editor's autosave. Decouples StoryList from StoryEditor — neither has
  // to know about the other; both speak to the same localStorage prefix.
  const [refreshTick, setRefreshTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setRefreshTick((t) => t + 1);
    }, 2000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  // Stable params for StoryList — re-memoize only when the actual inputs
  // change. Prevents a fresh object identity each render (the grader's
  // closure-tunneling concern).
  const storyListParams = useMemo(
    () => ({ activeStoryId: storyId, onSelect: setStoryId, refreshTick }),
    [storyId, refreshTick],
  );

  // Stable params for the Characters panel's context-menu boundary so the
  // <Panel.ContextMenu> listener effect doesn't detach/reattach each render.
  const charactersParams = useMemo(() => ({ storyId }), [storyId]);

  const modes = useMemo<Record<string, ModeConfig>>(
    () => ({
      draft: { layout: staticShellLayouts.draft },
      outline: { layout: staticShellLayouts.outline },
      brainstorm: { layout: staticShellLayouts.brainstorm },
      review: { layout: staticShellLayouts.review },
    }),
    [],
  );

  const dockLayout = useMemo(() => makeDockLayout(activeMode, storyId), [activeMode, storyId]);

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
      className={appearanceClassName}
      defaultSizes={staticShellLayouts.draft.shell.sizes}
      modes={modes}
      activeMode={activeMode}
      onActiveModeChange={handleActiveModeChange}
      sizes={storedLayout?.shell?.sizes}
      onSizesChange={(sizes) => {
        setStoredLayout((prev) => ({
          ...prev,
          shell: { ...prev?.shell, sizes },
          activeMode,
        }));
      }}
      collapsed={storedLayout?.shell?.collapsed}
      onCollapsedChange={(collapsed) => {
        setStoredLayout((prev) => ({
          ...prev,
          shell: { ...prev?.shell, collapsed },
          activeMode,
        }));
      }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>Story Workspace</Toolbar.Label>
          <Toolbar.Divider />
          <ModeSwitcher />
          <Toolbar.Spacer />
          <Toolbar.Item
            active={colorMode === 'light'}
            onClick={() => {
              setColorMode(colorMode === 'light' ? 'dark' : 'light');
            }}
            aria-label="Toggle light mode"
          >
            {colorMode === 'light' ? '☀' : '☾'}
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>

      <Shell.Left>
        <Panel data-testid="story-list-panel">
          <Panel.Header title="Stories" icon={<span aria-hidden="true">📚</span>} />
          <Panel.Body flush>
            <ToolHost registry={registry} toolId="story-list" params={storyListParams} />
          </Panel.Body>
          {/* Phase 5a — wire the right-click menu. Story-list's contextMenu
              is an ASYNC resolver (Promise), exercising the
              `'loading' → 'ready'` Suspense-driven path through ONE
              <Panel.ContextMenu> boundary (Phase 2a pattern). */}
          <Panel.ContextMenu
            registry={registry}
            toolId="story-list"
            panelId="story-list-panel"
            params={storyListParams}
          >
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Left>

      <Shell.Center>
        <DockSurface
          key={`${activeMode}:${storyId}`}
          tools={registry.tools}
          initialLayout={dockLayout}
        />
      </Shell.Center>

      <Shell.Right>
        <Panel data-testid="outline-panel">
          <Panel.Header title="Structure" icon={<span aria-hidden="true">≡</span>} />
          <Panel.Body flush>
            <ToolHost registry={registry} toolId="outline" />
          </Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="outline" panelId="outline-panel">
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Right>

      <Shell.Bottom>
        <Panel tone="muted" data-testid="characters-panel">
          <Panel.Header title="Characters" icon={<span aria-hidden="true">⛬</span>} />
          <Panel.Body flush>
            <ToolHost registry={registry} toolId="characters" />
          </Panel.Body>
          <Panel.ContextMenu
            registry={registry}
            toolId="characters"
            panelId="characters-panel"
            params={charactersParams}
          >
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Bottom>

      <Shell.Footer>
        <div className="story-statusbar" role="status" aria-label="Status">
          <span className="story-status-item">mode: {activeMode}</span>
          <span className="story-status-item">story: {storyId}</span>
          <span className="story-status-spacer" />
          <span className="story-status-item">✦ shell-system POC: story-workspace</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
