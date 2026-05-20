import { createToolRegistry, type ToolRegistry } from '@cosmos/shell-system';

// Tool descriptors are imported and composed here. Phase 3 ships with an empty
// registry; Phase 4 adds notesScratchpadTool; Phase 5 adds nodeMapTool.
export const tools: ToolRegistry = createToolRegistry({
  tools: [
    // (intentionally empty in Phase 3)
  ],
});
