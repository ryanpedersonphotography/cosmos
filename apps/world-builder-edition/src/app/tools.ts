import { createToolRegistry, type ToolRegistry } from '@cosmos/shell-system';
import { notesScratchpadTool } from '@cosmos/tool-notes-scratchpad';
import { nodeMapTool } from '@cosmos/tool-node-map';

export const tools: ToolRegistry = createToolRegistry({
  tools: [
    notesScratchpadTool,
    nodeMapTool,
  ],
});
