import {
  Shell,
  Panel,
  Toolbar,
  ToolHost,
  SplitSurface,
  type ModeConfig,
  type ShellCollapsed,
  type ShellSizes,
  type ToolRegistry,
} from 'shell-system';

/**
 * Phase 5d — Pure-traditional workspace shape.
 *
 * NO <DockSurface> anywhere. Shell.Center is a static CSS-grid + a
 * <SplitSurface> that hosts the editor next to the mind-map, so the
 * "two tools simultaneously" affordance dockview provides is matched
 * via primitive composition. Side rails are plain <Panel>s — same as
 * the dockview shape — so the diff between substrates is concentrated
 * in Shell.Center.
 *
 * Same `registry` arg as the dockview shape — substrate-agnosticism is
 * proved by tools rendering in BOTH shapes without any per-substrate
 * branching in tool code. Tools are `({params}) => JSX` — they do NOT
 * receive a `dockApi`, and they do NOT care what substrate they're in.
 *
 * Token discipline (Phase 5b lesson): every length/color in the CSS
 * grid below consumes a defined `--shell-*` token. No `var(--foo, …)`
 * fallback patterns, no hard-coded literals.
 */
export interface TraditionalWorkspaceProps {
  registry: ToolRegistry;
  storyId: string;
  activeMode: string;
  modes: Record<string, ModeConfig>;
  shellSizes?: Partial<ShellSizes>;
  shellCollapsed?: Partial<ShellCollapsed>;
  defaultShellSizes: ShellSizes;
  onShellSizesChange: (sizes: ShellSizes) => void;
  onShellCollapsedChange: (collapsed: ShellCollapsed) => void;
  onActiveModeChange: (next: string) => void;
  storyListParams: {
    activeStoryId: string;
    onSelect: (id: string) => void;
    refreshTick: number;
  };
  charactersParams: { storyId: string };
  appearanceClassName: string;
  colorMode: 'dark' | 'light';
  onColorModeChange: (next: 'dark' | 'light') => void;
  shapeSelector: React.ReactNode;
  storySwitcher: React.ReactNode;
  modeSwitcher: React.ReactNode;
}

export function TraditionalWorkspace({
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
  storyListParams,
  charactersParams,
  appearanceClassName,
  colorMode,
  onColorModeChange,
  shapeSelector,
  storySwitcher,
  modeSwitcher,
}: TraditionalWorkspaceProps) {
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
        {/*
          Pure-traditional center area. CSS grid hosts the panel chrome;
          a <SplitSurface> nested inside hosts the editor + mind-map
          side-by-side. The mind-map's `attachment` param is set so the
          brainstorm tool knows which story it's attached to — same
          convention the dockview shape uses for its 'brainstorm' mode.
        */}
        <div className="story-traditional-center" data-testid="traditional-center">
          <SplitSurface
            orientation="horizontal"
            data-testid="traditional-split"
            layout={{ editor: 60, 'mind-map': 40 }}
          >
            <SplitSurface.Pane id="editor">
              <Panel data-testid="traditional-editor-panel">
                <Panel.Header title="Draft" icon={<span aria-hidden="true">✎</span>} />
                <Panel.Body flush>
                  <ToolHost registry={registry} toolId="editor" params={{ storyId }} />
                </Panel.Body>
              </Panel>
            </SplitSurface.Pane>
            <SplitSurface.Pane id="mind-map">
              <Panel data-testid="traditional-mindmap-panel">
                <Panel.Header title="Mind Map" icon={<span aria-hidden="true">✦</span>} />
                <Panel.Body flush>
                  <ToolHost
                    registry={registry}
                    toolId="mind-map"
                    params={{
                      shape: 'radial',
                      attachment: { kind: 'story', id: storyId },
                    }}
                  />
                </Panel.Body>
              </Panel>
            </SplitSurface.Pane>
          </SplitSurface>
        </div>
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
            shape: traditional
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
