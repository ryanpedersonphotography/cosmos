import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { CommandRegistryProvider, createCommandRegistry } from '@cosmos/shell-system';
import { NodeMapComponent } from './node-map-component';
import { smallGraph, largeGraph } from './node-map.fixtures';

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta<typeof NodeMapComponent> = {
  title: 'Tools vNext/NodeMap',
  component: NodeMapComponent,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <div data-testid="node-map-root" style={{ height: 600, width: '100%' }}>
          <Story />
        </div>
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Visual entity graph editor wrapping @xyflow/react. Supports scene, character, and location entity nodes with drag-from-palette creation.' } },
  },
};
export default meta;
type Story = StoryObj<typeof NodeMapComponent>;

/** @summary empty canvas with palette */
export const Empty: Story = {
  args: { params: { instanceId: 'story-empty' } },
  play: async ({ canvasElement }) => { await expect(canvasElement.querySelector('[data-testid="node-map-root"]')).not.toBeNull(); },
  parameters: { docs: { description: { story: 'Empty canvas with entity palette. Drag items from the palette to create nodes.' } } },
};

/** @summary 3 entity nodes with edges */
export const SmallGraph: Story = {
  args: { params: { instanceId: 'story-small', initialNodes: smallGraph.nodes, initialEdges: smallGraph.edges } },
  parameters: { docs: { description: { story: '3 entity nodes (scene, character, location) with 2 edges.' } } },
};

/** @summary 50+ nodes performance test */
export const LargeGraph: Story = {
  args: { params: { instanceId: 'story-large', initialNodes: largeGraph.nodes, initialEdges: largeGraph.edges } },
  parameters: { docs: { description: { story: '50 nodes with 30 edges. Tests viewport and zoom behavior at scale.' } } },
};

/** @summary themed node map */
export const Themed: Story = {
  args: { params: { instanceId: 'story-themed', initialNodes: smallGraph.nodes, initialEdges: smallGraph.edges } },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on canvas and nodes.' } } },
};
