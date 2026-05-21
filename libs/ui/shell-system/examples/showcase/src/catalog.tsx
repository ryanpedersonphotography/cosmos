import {
  composeRegistries,
  createToolRegistry,
  defineConfiguration,
  defineTool,
  type ContextMenuItem,
  type ToolCatalog,
} from 'shell-system';
import { WelcomeTool, type WelcomeParams } from './tools/welcome';
import { NotesTool, type NotesParams } from './tools/notes';
import { InspectorTool, type InspectorParams } from './tools/inspector';
import { OutputTool, type OutputParams } from './tools/output';

// Inspector tool's right-click context menu — the items render under
// `<Panel.ContextMenu.Default>` chrome when a Panel wires
// `<Panel.ContextMenu registry={…} toolId="inspector">`.
const inspectorContextMenu: ContextMenuItem<InspectorParams>[] = [
  {
    kind: 'action',
    id: 'inspector.reload',
    label: 'Reload selection',
    run: () => undefined,
  },
  {
    kind: 'action',
    id: 'inspector.copyId',
    label: 'Copy selected node id',
    run: (ctx) => {
      const id = ctx.params?.selectedNodeId;
      if (id && typeof navigator !== 'undefined' && 'clipboard' in navigator) {
        void navigator.clipboard.writeText(id);
      }
    },
  },
  { kind: 'separator' },
  {
    kind: 'submenu',
    label: 'Group by',
    items: [
      { kind: 'action', id: 'inspector.groupByKind', label: 'Kind', run: () => undefined },
      { kind: 'action', id: 'inspector.groupByName', label: 'Name', run: () => undefined },
    ],
  },
];

// Three per-system catalogs composed into one. In a real consumer this
// shape lets each subsystem ship its own catalog and the host compose
// them at app init — the showcase mirrors that pattern at a small scale.
const editorCatalog: ToolCatalog = {
  tools: [
    defineTool<WelcomeParams>({
      id: 'welcome',
      label: 'Welcome',
      group: 'editors',
      Component: WelcomeTool,
    }),
    defineTool<NotesParams>({
      id: 'notes',
      label: 'Notes',
      group: 'editors',
      Component: NotesTool,
      configurations: [
        defineConfiguration<NotesParams>({
          id: 'blank',
          label: 'Blank note',
          params: { initialText: '' },
        }),
        defineConfiguration<NotesParams>({
          id: 'todo',
          label: 'TODO note',
          params: { initialText: '- [ ] ' },
        }),
      ],
    }),
  ],
};

const inspectorCatalog: ToolCatalog = {
  tools: [
    defineTool<InspectorParams>({
      id: 'inspector',
      label: 'Inspector',
      group: 'inspectors',
      Component: InspectorTool,
      contextMenu: inspectorContextMenu,
    }),
  ],
};

const outputCatalog: ToolCatalog = {
  tools: [
    defineTool<OutputParams>({
      id: 'output',
      label: 'Output',
      group: 'output',
      Component: OutputTool,
    }),
  ],
};

export const registry = composeRegistries(
  createToolRegistry(editorCatalog),
  createToolRegistry(inspectorCatalog),
  createToolRegistry(outputCatalog),
);
