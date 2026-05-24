import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React, { useState } from 'react';
import { AddToolMenu, type ToolPick } from '@cosmos/shell-system';
import { mockRegistry, emptyRegistry } from './tool-catalog.fixtures';

function ToolMenuHarness({ registry, label }: { registry: typeof mockRegistry; label?: string }) {
  const [picks, setPicks] = useState<string[]>([]);
  return (
    <div>
      <div style={{ marginBottom: 8, fontSize: 'var(--shell-text-sm)', opacity: 0.6 }} data-testid="pick-log">
        Picked: {picks.length === 0 ? '(none)' : picks.join(', ')}
      </div>
      <AddToolMenu
        registry={registry}
        onPick={(pick: ToolPick) => setPicks((p) => [...p, pick.toolId])}
        label={label}
        data-testid="tool-menu"
      />
    </div>
  );
}

const meta: Meta<typeof AddToolMenu> = {
  title: 'Primitives vNext/Shell System/AddToolMenu',
  component: AddToolMenu,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component: 'Tool picker menu that lists available tools from a ToolRegistry. Emits ToolPick on selection. Supports grouped display and configuration presets.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof AddToolMenu>;

/** @summary tool menu with 6 mock tools */
export const Default: Story = {
  render: () => <ToolMenuHarness registry={mockRegistry} />,
  play: async ({ canvasElement }) => {
    const menu = canvasElement.querySelector('[data-testid="tool-menu"]');
    await expect(menu).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Default tool menu with 6 mock tools across 3 groups. Click a tool to see the pick logged below.' } },
  },
};

/** @summary empty registry shows no tools */
export const EmptyRegistry: Story = {
  render: () => <ToolMenuHarness registry={emptyRegistry} label="No tools available" />,
  parameters: {
    docs: { description: { story: 'Empty registry with no tools registered. Tests the empty state of the picker.' } },
  },
};

/** @summary categorized tools with group headers */
export const Categorized: Story = {
  render: () => <ToolMenuHarness registry={mockRegistry} />,
  parameters: {
    docs: { description: { story: 'Tools organized by group (editors, visualization, planning, utilities). Groups appear as categories in the menu.' } },
  },
};

/** @summary themed tool menu with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => <ToolMenuHarness registry={mockRegistry} />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to menu chrome and tool items.' } },
  },
};
