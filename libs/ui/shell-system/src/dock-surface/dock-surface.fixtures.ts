import React from 'react';
import type { DockTool, DockPanelSpec } from './dock-surface';

function MockTool({ name, color }: { name: string; color: string }) {
  return function MockToolComponent({ params }: { params?: { instanceId?: string } }) {
    return React.createElement('div', {
      'data-testid': `mock-tool-${name.toLowerCase()}`,
      style: {
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--shell-font-sans)',
        fontSize: 'var(--shell-text-md)',
        color: 'var(--shell-fg-color)',
        background: `var(${color})`,
      },
    }, `${name} (${params?.instanceId ?? 'no-id'})`);
  };
}

export const mockEditorTool: DockTool<{ instanceId?: string }> = MockTool({ name: 'Editor', color: '--shell-bg-2-color' });
export const mockInspectorTool: DockTool<{ instanceId?: string }> = MockTool({ name: 'Inspector', color: '--shell-bg-1-color' });
export const mockTerminalTool: DockTool<{ instanceId?: string }> = MockTool({ name: 'Terminal', color: '--shell-bg-1-color' });

export const mockTools: Record<string, DockTool<unknown>> = {
  editor: mockEditorTool as DockTool<unknown>,
  inspector: mockInspectorTool as DockTool<unknown>,
  terminal: mockTerminalTool as DockTool<unknown>,
};

export const defaultWorkbenchLayout: DockPanelSpec[] = [
  { id: 'editor-1', toolId: 'editor', title: 'Editor' },
  {
    id: 'inspector-1',
    toolId: 'inspector',
    title: 'Inspector',
    position: { referencePanel: 'editor-1', direction: 'right' },
  },
  {
    id: 'terminal-1',
    toolId: 'terminal',
    title: 'Terminal',
    position: { referencePanel: 'editor-1', direction: 'below' },
  },
];

export const singlePanelLayout: DockPanelSpec[] = [
  { id: 'editor-1', toolId: 'editor', title: 'Editor' },
];

/**
 * Malformed layout that should not crash DockSurface.
 * Used to test graceful fallback on corrupt persisted state.
 */
export const corruptLayout = {
  grid: { root: { type: 'INVALID', data: null }, width: 0, height: 0 },
  panels: {},
  activeGroup: 'nonexistent',
} as unknown;
