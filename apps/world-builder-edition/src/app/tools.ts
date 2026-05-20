import { createToolRegistry, type ToolRegistry } from '@cosmos/shell-system';
import { notesScratchpadTool } from '@cosmos/tool-notes-scratchpad';

export const tools: ToolRegistry = createToolRegistry({
  tools: [
    notesScratchpadTool,
  ],
});
