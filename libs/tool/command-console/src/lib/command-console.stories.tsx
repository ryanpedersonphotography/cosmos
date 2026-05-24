import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { CommandRegistryProvider, createCommandRegistry } from '@cosmos/shell-system';
import { CommandConsoleComponent } from './command-console-component';
import { defaultParams, withCommandsParams } from './command-console.fixtures';

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta<typeof CommandConsoleComponent> = {
  title: 'Tools vNext/CommandConsole',
  component: CommandConsoleComponent,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <div data-testid="console-root" className="shell-theme-default shell-mode-dark shell-style-voyager" style={{ height: 400, width: '100%' }}>
          <Story />
        </div>
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Interactive command console with input prompt, output history, and registered command execution. Supports autocomplete and mixed entry types (input, output, error, system).' } },
  },
};
export default meta;
type Story = StoryObj<typeof CommandConsoleComponent>;

/** @summary empty console with prompt */
export const Default: Story = {
  args: { params: defaultParams },
  play: async ({ canvasElement }) => { await expect(canvasElement.querySelector('[data-testid="console-root"]')).not.toBeNull(); },
  parameters: { docs: { description: { story: 'Empty console with input prompt. Type commands and press Enter to execute.' } } },
};

/** @summary console with pre-registered commands */
export const WithCommands: Story = {
  args: { params: withCommandsParams },
  parameters: { docs: { description: { story: 'Console with help, echo, and clear commands registered. Type help for a command list.' } } },
};

/** @summary themed console */
export const Themed: Story = {
  args: { params: defaultParams },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on console chrome and text.' } } },
};
