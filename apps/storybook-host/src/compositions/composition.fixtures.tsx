import {
  createToolRegistry,
  type DockPanelSpec,
} from '@cosmos/shell-system';
import { nodeMapTool } from '@cosmos/tool-node-map';
import { proseEditorTool } from '@cosmos/tool-prose-editor';
import { beatBoardTool } from '@cosmos/tool-beat-board';
import { commandConsoleTool } from '@cosmos/tool-command-console';
import { markdownPreviewTool } from '@cosmos/tool-markdown-preview';

export const compositionRegistry = createToolRegistry({
  tools: [
    nodeMapTool,
    proseEditorTool,
    beatBoardTool,
    commandConsoleTool,
    markdownPreviewTool,
  ],
});

export const nodeMapWorkbench: DockPanelSpec[] = [
  { id: 'node-map-1', toolId: 'node-map', title: 'Node Map' },
];

export const proseEditorWorkbench: DockPanelSpec[] = [
  { id: 'prose-editor-1', toolId: 'prose-editor', title: 'Prose Editor' },
];

export const kanbanWorkbench: DockPanelSpec[] = [
  { id: 'beat-board-1', toolId: 'beat-board', title: 'Beat Board' },
];

export const markdownWorkbench: DockPanelSpec[] = [
  { id: 'markdown-1', toolId: 'markdown-preview', title: 'Markdown Preview' },
];

export const mixedWorkbench: DockPanelSpec[] = [
  { id: 'prose-1', toolId: 'prose-editor', title: 'Chapter 1' },
  {
    id: 'node-map-1',
    toolId: 'node-map',
    title: 'World Map',
    position: { referencePanel: 'prose-1', direction: 'right' },
  },
  {
    id: 'console-1',
    toolId: 'command-console',
    title: 'Console',
    position: { referencePanel: 'prose-1', direction: 'below' },
  },
];
