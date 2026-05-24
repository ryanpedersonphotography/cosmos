import React from 'react';
import { createToolRegistry, defineTool } from '@cosmos/shell-system';

const MockTool = ({ label }: { label: string }) =>
  function MockToolComponent() {
    return <div>{label}</div>;
  };

export const mockRegistryTools = [
  defineTool({ id: 'editor', label: 'Editor', description: 'Rich text editor', group: 'editors', Component: MockTool({ label: 'Editor' }) }),
  defineTool({ id: 'markdown', label: 'Markdown Preview', description: 'Live markdown rendering', group: 'editors', Component: MockTool({ label: 'Markdown' }) }),
  defineTool({ id: 'node-map', label: 'Node Map', description: 'Visual graph editor', group: 'visualization', Component: MockTool({ label: 'Node Map' }) }),
  defineTool({ id: 'beat-board', label: 'Beat Board', description: 'Story beat planner', group: 'planning', Component: MockTool({ label: 'Beat Board' }) }),
  defineTool({ id: 'console', label: 'Console', description: 'Command console', group: 'utilities', Component: MockTool({ label: 'Console' }) }),
  defineTool({ id: 'inspector', label: 'Inspector', description: 'Property inspector', group: 'utilities', Component: MockTool({ label: 'Inspector' }) }),
];

export const mockRegistry = createToolRegistry({ tools: mockRegistryTools });

export const emptyRegistry = createToolRegistry({ tools: [] });

export const categorizedRegistry = createToolRegistry({ tools: mockRegistryTools });
