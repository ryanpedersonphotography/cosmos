import * as React from 'react';
import {
  Shell,
  Panel,
  Toolbar,
  DockSurface,
  SplitSurface,
  composeRegistries,
  createToolRegistry,
  defineTool,
  defineConfiguration,
  type DockPanelSpec,
  type ToolCatalog,
} from 'shell-system';

interface EditorParams {
  storyId?: string;
}
interface MindMapParams {
  attachment?: { kind: string; id: string };
}

function StoryEditor({ params }: { params?: EditorParams }) {
  return (
    <textarea
      aria-label="Story body"
      defaultValue={`editing ${params?.storyId ?? '(unknown)'}`}
      style={{ width: '100%', height: '100%' }}
    />
  );
}
function MindMap({ params }: { params?: MindMapParams }) {
  const a = params?.attachment;
  return (
    <div>
      <span>mind-map</span>
      {a && (
        <span>
          attached to {a.kind}: {a.id}
        </span>
      )}
    </div>
  );
}
function OutlineList() {
  return (
    <ol className="outline-list">
      <li>beat-1</li>
    </ol>
  );
}
function StoryList() {
  return <div>stories</div>;
}

const writingCatalog: ToolCatalog = {
  tools: [
    defineTool<EditorParams>({
      id: 'editor',
      label: 'Editor',
      group: 'writing',
      Component: StoryEditor,
      configurations: [defineConfiguration({ id: 'default', label: 'Default', params: {} })],
    }),
  ],
};
const structureCatalog: ToolCatalog = {
  tools: [
    defineTool({ id: 'outline', label: 'Outline', group: 'structure', Component: OutlineList }),
    defineTool({ id: 'story-list', label: 'Stories', group: 'writing', Component: StoryList }),
  ],
};
const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<MindMapParams>({
      id: 'mind-map',
      label: 'Mind Map',
      group: 'brainstorm',
      Component: MindMap,
      configurations: [
        defineConfiguration<MindMapParams>({ id: 'radial', label: 'Radial', params: {} }),
      ],
    }),
  ],
};
const registry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
  createToolRegistry(brainstormCatalog),
);

type Shape = 'dockview' | 'traditional';
type Mode = 'draft' | 'outline' | 'brainstorm' | 'review';
const MODES: { id: Mode; label: string }[] = [
  { id: 'draft', label: '✎ Draft' },
  { id: 'outline', label: '☱ Outline' },
  { id: 'brainstorm', label: '✦ Brainstorm' },
  { id: 'review', label: '✓ Review' },
];
const STORIES = [
  { id: 'lab-notebook', title: 'The Lab Notebook' },
  { id: 'gilded-cage', title: 'Gilded Cage' },
  { id: 'undelivered', title: 'Undelivered' },
] as const;

function buildDockLayout(mode: Mode, storyId: string): DockPanelSpec[] {
  if (mode === 'brainstorm')
    return [
      {
        ...registry.makePanelSpec({ id: 'mind-map', toolId: 'mind-map', configId: 'radial' }),
        params: { attachment: { kind: 'story', id: storyId } },
      },
    ];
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

// `/workspace-shapes` — both dockview and traditional CSS-grid substrates
// behind a shape switcher. Same registry serves both shapes; flipping shape
// preserves story id + active mode. Hosts `workspace-shapes.spec.ts` (Phase 1.2).
export function WorkspaceShapesRoute() {
  const [shape, setShape] = React.useState<Shape>('dockview');
  const [mode, setMode] = React.useState<Mode>('draft');
  const [storyId, setStoryId] = React.useState<string>('lab-notebook');
  const [colorMode, setColorMode] = React.useState<'dark' | 'light'>('dark');
  const className = `shell-theme-default shell-mode-${colorMode} shell-style-voyager`;
  const sidesOpen = mode === 'review' || mode === 'outline';
  const sizes = { top: 36, left: 220, right: sidesOpen ? 260 : 0, bottom: 0, footer: 22 };
  const dockLayout = buildDockLayout(mode, storyId);
  return (
    <Shell className={className} defaultSizes={sizes} sizes={sizes}>
      <Shell.Top>
        <Toolbar>
          <div data-testid="shape-switcher">
            <Toolbar.Label>Shape</Toolbar.Label>
            <Toolbar.Item
              active={shape === 'dockview'}
              data-testid="shape-switcher-dockview"
              onClick={() => {
                setShape('dockview');
              }}
            >
              Dockview
            </Toolbar.Item>
            <Toolbar.Item
              active={shape === 'traditional'}
              data-testid="shape-switcher-traditional"
              onClick={() => {
                setShape('traditional');
              }}
            >
              Traditional
            </Toolbar.Item>
          </div>
          <Toolbar.Divider />
          {MODES.map((m) => (
            <Toolbar.Item
              key={m.id}
              active={mode === m.id}
              onClick={() => {
                setMode(m.id);
              }}
            >
              {m.label}
            </Toolbar.Item>
          ))}
          <Toolbar.Divider />
          <div data-testid="story-switcher">
            {STORIES.map((s) => (
              <Toolbar.Item
                key={s.id}
                active={storyId === s.id}
                onClick={() => {
                  setStoryId(s.id);
                }}
                data-testid={`story-switcher-${s.id}`}
              >
                {s.title}
              </Toolbar.Item>
            ))}
          </div>
          <Toolbar.Spacer />
          <Toolbar.Item
            aria-label="Toggle light mode"
            onClick={() => {
              setColorMode((cm) => (cm === 'dark' ? 'light' : 'dark'));
            }}
          >
            Toggle light mode
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>
      <Shell.Left>
        <Panel data-testid="story-list-panel">
          <Panel.Header title="Stories" />
          <Panel.Body>
            <StoryList />
          </Panel.Body>
        </Panel>
      </Shell.Left>
      <Shell.Center>
        {shape === 'dockview' ? (
          <DockSurface
            key={`${mode}-${storyId}`}
            tools={registry.tools}
            initialLayout={dockLayout}
          />
        ) : (
          <div
            data-testid="traditional-center"
            style={{ height: '100%', background: 'var(--shell-bg-1-color)' }}
          >
            <SplitSurface orientation="horizontal">
              <SplitSurface.Pane id="editor" defaultSize="50%" minSize="120px">
                <div data-testid="traditional-editor-panel" style={{ height: '100%' }}>
                  <StoryEditor params={{ storyId }} />
                </div>
              </SplitSurface.Pane>
              <SplitSurface.Pane id="mindmap" defaultSize="50%" minSize="120px">
                <div data-testid="traditional-mindmap-panel" style={{ height: '100%' }}>
                  <MindMap params={{ attachment: { kind: 'story', id: storyId } }} />
                </div>
              </SplitSurface.Pane>
            </SplitSurface>
          </div>
        )}
      </Shell.Center>
      <Shell.Right>
        <Panel data-testid="outline-panel">
          <Panel.Header title="Outline" />
          <Panel.Body>
            <OutlineList />
          </Panel.Body>
        </Panel>
      </Shell.Right>
      <Shell.Footer>
        <div role="status" aria-label="Status">
          <span>shape: {shape}</span>
          <span>story: {storyId}</span>
          <span>mode: {mode}</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
