import {
  Shell,
  Panel,
  composeRegistries,
  createToolRegistry,
  defineTool,
  type ContextMenuItem,
  type ToolCatalog,
} from 'shell-system';

function OutlineContents() {
  return <div>outline contents</div>;
}

const outlineContextMenu: ContextMenuItem[] = [
  { kind: 'action', id: 'collapse-all', label: 'Collapse all', run: () => undefined },
  { kind: 'action', id: 'expand-all', label: 'Expand all', run: () => undefined },
  { kind: 'separator' },
  {
    kind: 'submenu',
    label: 'Sort by',
    items: [
      { kind: 'action', id: 'sort-name', label: 'Name', run: () => undefined },
      { kind: 'action', id: 'sort-kind', label: 'Kind', run: () => undefined },
    ],
  },
];

const catalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'outline',
      label: 'Outline',
      group: 'workspace',
      Component: OutlineContents,
      contextMenu: outlineContextMenu,
    }),
  ],
};
const registry = composeRegistries(createToolRegistry(catalog));

// `/context-menu-default` — outline panel in Shell.Right with the default
// `<Panel.ContextMenu.Default>` renderer. Hosts `panel-context-menu.spec.ts`
// (Phase 1.2). Shell.Top is mounted so the spec's outside-click target
// (`.shell-region-top`) is present.
export function ContextMenuDefaultRoute() {
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 32, left: 0, right: 280, bottom: 0, footer: 0 }}
    >
      <Shell.Top />
      <Shell.Right>
        <Panel data-testid="outline-panel">
          <Panel.Header title="Outline" />
          <Panel.Body>
            <OutlineContents />
          </Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="outline" panelId="outline-panel">
            {(state) => <Panel.ContextMenu.Default state={state} />}
          </Panel.ContextMenu>
        </Panel>
      </Shell.Right>
    </Shell>
  );
}
