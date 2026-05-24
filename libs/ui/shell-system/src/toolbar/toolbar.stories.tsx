import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { Toolbar, Gear, Plus, Refresh } from '@cosmos/shell-system';

const meta: Meta<typeof Toolbar> = {
  title: 'Primitives vNext/Shell System/Toolbar',
  component: Toolbar,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Flex-row toolbar for shell regions. Compound component with Toolbar.Item (button), Toolbar.Spacer, Toolbar.Divider, and Toolbar.Label. Items support active, disabled, and iconOnly states.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Toolbar>;

/** @summary toolbar with labels, divider, spacer, icon */
export const Default: Story = {
  render: () => (
    <Toolbar>
      <Toolbar.Label data-testid="toolbar-label">File</Toolbar.Label>
      <Toolbar.Divider />
      <Toolbar.Item data-testid="toolbar-item-open">Open</Toolbar.Item>
      <Toolbar.Item data-testid="toolbar-item-save">Save</Toolbar.Item>
      <Toolbar.Spacer />
      <Toolbar.Item data-testid="toolbar-item-gear"><Gear /></Toolbar.Item>
    </Toolbar>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="toolbar-label"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="toolbar-item-open"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Standard toolbar with label, divider, text items, spacer, and icon item. The most common toolbar layout.' } },
  },
};

/** @summary icon-only toolbar items */
export const WithIcons: Story = {
  render: () => (
    <Toolbar>
      <Toolbar.Item data-testid="icon-plus"><Plus /></Toolbar.Item>
      <Toolbar.Item data-testid="icon-refresh"><Refresh /></Toolbar.Item>
      <Toolbar.Divider />
      <Toolbar.Item data-testid="icon-gear"><Gear /></Toolbar.Item>
    </Toolbar>
  ),
  parameters: {
    docs: { description: { story: 'Toolbar with icon-only items. Use for compact toolbars where labels would crowd.' } },
  },
};

/** @summary active, normal, and disabled item states */
export const ActiveAndDisabled: Story = {
  render: () => (
    <Toolbar>
      <Toolbar.Item active data-testid="item-active">Active</Toolbar.Item>
      <Toolbar.Item data-testid="item-normal">Normal</Toolbar.Item>
      <Toolbar.Item disabled data-testid="item-disabled">Disabled</Toolbar.Item>
    </Toolbar>
  ),
  parameters: {
    docs: { description: { story: 'Item states: active (highlighted), normal, and disabled (dimmed, non-interactive).' } },
  },
};

/** @summary vertical toolbar orientation */
export const Vertical: Story = {
  render: () => (
    <div style={{ height: 200 }}>
      <Toolbar orientation="vertical">
        <Toolbar.Item><Plus /></Toolbar.Item>
        <Toolbar.Item><Refresh /></Toolbar.Item>
        <Toolbar.Divider />
        <Toolbar.Item><Gear /></Toolbar.Item>
      </Toolbar>
    </div>
  ),
  parameters: {
    docs: { description: { story: 'Vertical toolbar layout. Use for side-rail toolbars in shell regions.' } },
  },
};

/** @summary forced pseudo-states on toolbar items */
export const HandleStates: Story = {
  render: () => (
    <Toolbar>
      <Toolbar.Item data-testid="item-hover">Hover me</Toolbar.Item>
      <Toolbar.Item data-testid="item-focus">Focus me</Toolbar.Item>
      <Toolbar.Item active data-testid="item-active">Active</Toolbar.Item>
    </Toolbar>
  ),
  parameters: {
    pseudo: {
      hover: '[data-testid="item-hover"]',
      focus: '[data-testid="item-focus"]',
    },
    docs: { description: { story: 'Forced hover and focus pseudo-states on toolbar items. Verifies visual feedback for interaction chrome.' } },
  },
};

/** @summary themed toolbar with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <Toolbar>
      <Toolbar.Label>File</Toolbar.Label>
      <Toolbar.Divider />
      <Toolbar.Item>Open</Toolbar.Item>
      <Toolbar.Item>Save</Toolbar.Item>
      <Toolbar.Spacer />
      <Toolbar.Item><Gear /></Toolbar.Item>
    </Toolbar>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to toolbar chrome.' } },
  },
};
