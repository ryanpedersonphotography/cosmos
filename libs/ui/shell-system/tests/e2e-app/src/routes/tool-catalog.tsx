import * as React from 'react';
import {
  Shell,
  Toolbar,
  DockSurface,
  AddToolMenu,
  addDockPanel,
  makePanelSpecFromToolPick,
  composeRegistries,
  createToolRegistry,
  defineTool,
  defineConfiguration,
  type DockPanelSpec,
  type DockviewApi,
  type ToolCatalog,
} from 'shell-system';

interface NodeMapParams {
  layout?: 'tree' | 'force' | 'grid';
  attachment?: { kind: string; id: string };
}

function NodeMap({ params }: { params?: NodeMapParams }) {
  const layout = params?.layout ?? 'tree';
  const attachment = params?.attachment;
  return (
    <div className="nodemap" data-layout={layout}>
      <span>layout: {layout}</span>
      {attachment && (
        <span>
          attached to {attachment.kind}: {attachment.id}
        </span>
      )}
    </div>
  );
}
function Welcome() {
  return <div>welcome</div>;
}

const workspaceCatalog: ToolCatalog = {
  tools: [defineTool({ id: 'welcome', label: 'Welcome', group: 'workspace', Component: Welcome })],
};
const focusCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'focus-placeholder',
      label: 'Focus mode',
      group: 'focus',
      Component: Welcome,
    }),
  ],
};
const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<NodeMapParams>({
      id: 'node-map',
      label: 'Node Map Editor',
      group: 'brainstorm',
      Component: NodeMap,
      configurations: [
        defineConfiguration<NodeMapParams>({
          id: 'hierarchical',
          label: 'Hierarchical (Tree)',
          params: { layout: 'tree' },
        }),
        defineConfiguration<NodeMapParams>({
          id: 'force',
          label: 'Force-directed',
          params: { layout: 'force' },
        }),
      ],
    }),
  ],
};
const registry = composeRegistries(
  createToolRegistry(workspaceCatalog),
  createToolRegistry(focusCatalog),
  createToolRegistry(brainstormCatalog),
);

const initialLayout: DockPanelSpec[] = [
  registry.makePanelSpec({ id: 'welcome', toolId: 'welcome' }),
];
const brainstormLayout: DockPanelSpec[] = [
  {
    ...registry.makePanelSpec({ id: 'brainstorm-nodemap', toolId: 'node-map', configId: 'force' }),
    params: {
      ...(registry.resolveParams('node-map', 'force') as Record<string, unknown>),
      attachment: { kind: 'story', id: 'story-123' },
    },
  },
];

// `/tool-catalog` — registry composed via composeRegistries + Brainstorm
// mode + Add tool button. Hosts `tool-catalog.spec.ts` (Phase 1.2).
export function ToolCatalogRoute() {
  const apiRef = React.useRef<DockviewApi | null>(null);
  const [mode, setMode] = React.useState<'workspace' | 'brainstorm'>('workspace');
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const dockLayout = mode === 'brainstorm' ? brainstormLayout : initialLayout;
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 32, left: 0, right: 0, bottom: 0, footer: 22 }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Item
            active={pickerOpen}
            aria-label="Add tool"
            onClick={() => {
              setPickerOpen((v) => !v);
            }}
          >
            + Add
          </Toolbar.Item>
          <Toolbar.Item
            active={mode === 'brainstorm'}
            onClick={() => {
              setMode((m) => (m === 'brainstorm' ? 'workspace' : 'brainstorm'));
            }}
          >
            ✦ Brainstorm
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>
      <Shell.Center>
        <DockSurface
          key={mode}
          tools={registry.tools}
          initialLayout={dockLayout}
          onReady={(api) => {
            apiRef.current = api;
          }}
        />
        {pickerOpen && (
          <AddToolMenu
            label="Add a tool"
            registry={registry}
            expandConfigurations
            onPick={(pick) => {
              const spec = makePanelSpecFromToolPick({
                registry,
                pick,
                id: `${pick.toolId}-${pick.configId ?? 'default'}-${Date.now().toString()}`,
              });
              if (apiRef.current) addDockPanel(apiRef.current, spec, { tools: registry.tools });
              setPickerOpen(false);
            }}
          />
        )}
      </Shell.Center>
      <Shell.Footer>
        <Toolbar>
          <Toolbar.Label>mode: {mode}</Toolbar.Label>
        </Toolbar>
      </Shell.Footer>
    </Shell>
  );
}
