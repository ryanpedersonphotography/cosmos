import { useCallback, useMemo, useRef } from 'react';
import {
  Shell,
  Panel,
  Toolbar,
  DockSurface,
  ToolHost,
  type DockPanelSpec,
  type DockviewApi,
  type ModeConfig,
  type SerializedDockLayout,
  type ShellCollapsed,
  type ShellSizes,
  type ToolRegistry,
} from 'shell-system';

import { useStoryLayout } from '../use-story-layout';

/**
 * Phase 5d — Dockview-substrate workspace shape.
 *
 * Mirrors the original story-workspace App: <DockSurface> in Shell.Center,
 * lightweight <Panel>s + <ToolHost>s in the Left/Right/Bottom rails. Uses
 * the same `registry` argument as the traditional shape — substrate
 * agnosticism is proved by the fact that tools render in BOTH shapes
 * without any per-substrate branching in tool code.
 *
 * Per-story dock layout is persisted via `useStoryLayout` (Phase 5c /
 * Phase 4 `useVersionedStorage`). Mode / shell-region sizing is driven by
 * the props this component receives — App.tsx owns the persisted-shell
 * envelope so both substrates write to the same key.
 */
export interface DockviewWorkspaceProps {
  /** Tool registry. Identical instance is used by the traditional shape. */
  registry: ToolRegistry;
  /** Active story id — keys per-story persistence + populates editor params. */
  storyId: string;
  /** Active mode (`draft` | `outline` | `brainstorm` | `review`). Drives the
   *  initial dock layout when no per-story snapshot exists yet. */
  activeMode: string;
  /** Mode configs forwarded to <Shell modes>. */
  modes: Record<string, ModeConfig>;
  /** Shell-region sizes from the parent's persisted layout. */
  shellSizes?: Partial<ShellSizes>;
  /** Shell-region collapsed state from the parent's persisted layout. */
  shellCollapsed?: Partial<ShellCollapsed>;
  /** Default sizes used when the persisted shell-layout is missing. */
  defaultShellSizes: ShellSizes;
  /** Persisted-shell writer. App.tsx merges these deltas into its
   *  useLocalStorageLayout payload. */
  onShellSizesChange: (sizes: ShellSizes) => void;
  onShellCollapsedChange: (collapsed: ShellCollapsed) => void;
  /** Mode-change handler from App.tsx (writes activeMode into storage). */
  onActiveModeChange: (next: string) => void;
  /** Make the initial DockSurface layout for a given (mode, storyId) pair. */
  makeDockLayout: (mode: string, storyId: string) => DockPanelSpec[];
  /** Stable params for the StoryList tool. */
  storyListParams: { activeStoryId: string; onSelect: (id: string) => void; refreshTick: number };
  /** Stable params for the Characters tool's context-menu boundary. */
  charactersParams: { storyId: string };
  /** Appearance class. */
  appearanceClassName: string;
  /** Color-mode (dark | light) for the Shell.Top toggle. */
  colorMode: 'dark' | 'light';
  onColorModeChange: (next: 'dark' | 'light') => void;
  /** Workspace-shape selector slot — rendered between the mode and theme
   *  toggles on the toolbar. Owned by App.tsx so both shapes share the
   *  same selector instance. */
  shapeSelector: React.ReactNode;
  /** Story-switcher slot (Phase 5c) — owned by App.tsx so both shapes
   *  present the same switcher. */
  storySwitcher: React.ReactNode;
  /** Mode-switcher slot — owned by App.tsx so both shapes share. */
  modeSwitcher: React.ReactNode;
  /** Forwarded from <DockSurface onReady>. App.tsx stores the api in
   *  its own ref so the chooser-pick handler can call
   *  `replaceDockPanel(api, …)`. Plain callback rather than a mutable
   *  ref-prop so react-compiler doesn't flag the assignment. */
  onDockReady: (api: DockviewApi) => void;
}

/**
 * `DockviewWorkspace` — Shell.Center hosts a <DockSurface>; rails are
 * plain <Panel>s. This is the shape the story-workspace example shipped
 * with before Phase 5d.
 */
export function DockviewWorkspace({
  registry,
  storyId,
  activeMode,
  modes,
  shellSizes,
  shellCollapsed,
  defaultShellSizes,
  onShellSizesChange,
  onShellCollapsedChange,
  onActiveModeChange,
  makeDockLayout,
  storyListParams,
  charactersParams,
  appearanceClassName,
  colorMode,
  onColorModeChange,
  shapeSelector,
  storySwitcher,
  modeSwitcher,
  onDockReady,
}: DockviewWorkspaceProps) {
  const dockLayout = useMemo(
    () => makeDockLayout(activeMode, storyId),
    [makeDockLayout, activeMode, storyId],
  );

  // Per-story persisted dock layout (Phase 5c / Phase 4
  // `useVersionedStorage`). `persistedLayout === null` until the user has
  // moved or resized panels — until then the controlled `layout` prop
  // stays undefined and the declarative `initialLayout` wins.
  const [persistedLayout, writePersistedLayout] = useStoryLayout(storyId);
  // Snapshot `persistedLayout` in a ref so the layout-change callback's
  // closure stays stable while still reading the latest createdAt
  // timestamp — same pattern App.tsx used before the workspace split.
  const persistedLayoutRef = useRef(persistedLayout);
  persistedLayoutRef.current = persistedLayout;

  const handleDockLayoutChange = useCallback(
    (layout: SerializedDockLayout) => {
      writePersistedLayout({
        layout,
        metadata: {
          createdAt: persistedLayoutRef.current?.metadata.createdAt ?? new Date().toISOString(),
        },
      });
    },
    [writePersistedLayout],
  );

  return (
    <Shell
      className={appearanceClassName}
      defaultSizes={defaultShellSizes}
      modes={modes}
      activeMode={activeMode}
      onActiveModeChange={onActiveModeChange}
      sizes={shellSizes}
      onSizesChange={onShellSizesChange}
      collapsed={shellCollapsed}
      onCollapsedChange={onShellCollapsedChange}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>Story Workspace</Toolbar.Label>
          <Toolbar.Divider />
          {modeSwitcher}
          <Toolbar.Divider />
          {storySwitcher}
          <Toolbar.Divider />
          {shapeSelector}
          <Toolbar.Spacer />
          <Toolbar.Item
            active={colorMode === 'light'}
            onClick={() => {
              onColorModeChange(colorMode === 'light' ? 'dark' : 'light');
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
          // Re-mount on story OR mode change so the per-story persisted
          // snapshot (or the mode-derived fresh layout) is applied
          // cleanly. Matches the original App.tsx key strategy.
          key={`${activeMode}:${storyId}`}
          tools={registry.tools}
          initialLayout={dockLayout}
          layout={persistedLayout?.layout}
          onLayoutChange={handleDockLayoutChange}
          onReady={onDockReady}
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
          <span className="story-status-item" data-testid="shape-indicator">
            shape: dockview
          </span>
          <span className="story-status-item">mode: {activeMode}</span>
          <span className="story-status-item">story: {storyId}</span>
          <span className="story-status-spacer" />
          <span className="story-status-item">✦ shell-system POC: story-workspace</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
