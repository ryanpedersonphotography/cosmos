import { createToolRegistry, type ToolRegistry } from '@cosmos/shell-system';
import { notesScratchpadTool } from '@cosmos/tool-notes-scratchpad';
import { nodeMapTool } from '@cosmos/tool-node-map';
import { markdownPreviewTool } from '@cosmos/tool-markdown-preview';
import { beatBoardTool } from '@cosmos/tool-beat-board';
import { commandConsoleTool } from '@cosmos/tool-command-console';
import { proseEditorTool } from '@cosmos/tool-prose-editor';

export const tools: ToolRegistry = createToolRegistry({
  tools: [
    notesScratchpadTool,
    nodeMapTool,
    markdownPreviewTool,
    beatBoardTool,
    commandConsoleTool,
    proseEditorTool,
  ],
});
