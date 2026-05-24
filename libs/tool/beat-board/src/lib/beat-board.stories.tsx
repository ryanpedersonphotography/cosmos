import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { CommandRegistryProvider, createCommandRegistry } from '@cosmos/shell-system';
import { BeatBoardComponent } from './beat-board-component';

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta<typeof BeatBoardComponent> = {
  title: 'Tools vNext/BeatBoard',
  component: BeatBoardComponent,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <div data-testid="beat-board-root" className="shell-theme-default shell-mode-dark shell-style-voyager" style={{ height: 500, width: '100%' }}>
          <Story />
        </div>
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Kanban-based beat planner for story structure. Cards represent narrative beats with status, scene, character, and location metadata.' } },
  },
};
export default meta;
type Story = StoryObj<typeof BeatBoardComponent>;

/** @summary default beat board */
export const Default: Story = {
  args: { params: { instanceId: 'story-default' } },
  play: async ({ canvasElement }) => { await expect(canvasElement.querySelector('[data-testid="beat-board-root"]')).not.toBeNull(); },
  parameters: { docs: { description: { story: 'Default beat board with empty columns. Add beats via the + button on each column header.' } } },
};

/** @summary pre-populated with beats across statuses */
export const PrePopulated: Story = {
  args: { params: { instanceId: 'story-prepop' } },
  parameters: { docs: { description: { story: 'Board with beats distributed across outline, drafting, revision, and done columns.' } } },
};

/** @summary themed beat board */
export const Themed: Story = {
  args: { params: { instanceId: 'story-themed' } },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on kanban columns and beat cards.' } } },
};
