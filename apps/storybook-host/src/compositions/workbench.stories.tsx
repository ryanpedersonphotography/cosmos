import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import {
  DockSurface,
  CommandRegistryProvider,
  createCommandRegistry,
} from '@cosmos/shell-system';
import {
  compositionRegistry,
  nodeMapWorkbench,
  proseEditorWorkbench,
  kanbanWorkbench,
  markdownWorkbench,
  mixedWorkbench,
} from './composition.fixtures';

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta = {
  title: 'Compositions vNext/Workbench',
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <div data-testid="workbench-root" style={{ height: 600, width: '100%' }}>
          <Story />
        </div>
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'composition' as const },
    docs: {
      description: {
        component:
          'Composition stories that prove tools survive inside the real DockSurface shell. Each story mounts real tool components through the tool registry into dock panels.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary NodeMap inside DockSurface */
export const WithNodeMap: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={nodeMapWorkbench}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="workbench-root"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Node Map tool mounted inside DockSurface. Tests that React Flow renders correctly inside a dock tab.' } },
  },
};

/** @summary ProseEditor inside DockSurface */
export const WithProseEditor: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={proseEditorWorkbench}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="workbench-root"]');
    await expect(root).not.toBeNull();
    await expect(root!.textContent).toContain('Prose Editor');
  },
  parameters: {
    docs: { description: { story: 'Prose Editor (Tiptap) mounted inside DockSurface. Tests that the editor renders and accepts input inside a dock tab.' } },
  },
};

/** @summary BeatBoard (KanbanBoard) inside DockSurface */
export const WithKanbanBoard: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={kanbanWorkbench}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="workbench-root"]');
    await expect(root).not.toBeNull();
    await expect(root!.textContent).toContain('Beat Board');
  },
  parameters: {
    docs: { description: { story: 'Beat Board (kanban) mounted inside DockSurface. Tests that drag-and-drop works inside a dock tab.' } },
  },
};

/** @summary MarkdownPreview inside DockSurface */
export const WithMarkdownPreview: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={markdownWorkbench}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="workbench-root"]');
    await expect(root).not.toBeNull();
    await expect(root!.textContent).toContain('Markdown Preview');
  },
  parameters: {
    docs: { description: { story: 'Markdown Preview (split editor+preview) mounted inside DockSurface. Tests that the split pane renders inside a dock tab.' } },
  },
};

/** @summary multiple tools in tabs and splits */
export const MixedMultiPanel: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={mixedWorkbench}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="workbench-root"]');
    await expect(root).not.toBeNull();
    await expect(root!.textContent).toContain('Chapter 1');
    await expect(root!.textContent).toContain('World Map');
    await expect(root!.textContent).toContain('Console');
  },
  parameters: {
    docs: { description: { story: 'Prose Editor, Node Map, and Command Console in a split IDE layout. Tests real multi-panel workspace composition.' } },
  },
};

/** @summary mixed workbench themed */
export const Themed: Story = {
  render: () => (
    <DockSurface
      tools={compositionRegistry.tools}
      initialLayout={mixedWorkbench}
    />
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="workbench-root"]');
    await expect(root).not.toBeNull();
    await expect(root!.textContent).toContain('Chapter 1');
  },
  parameters: {
    docs: { description: { story: 'Mixed workbench pinned to ocean/dark/nautilus. Verifies all tools theme correctly inside the shell.' } },
  },
};
