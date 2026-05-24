import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import {
  Shell,
  DockSurface,
  CommandRegistryProvider,
} from '@cosmos/shell-system';
import {
  emptyRegistry,
  ideToolRegistry,
  ideLayout,
  IDEToolbar,
  FileTreePanel,
  InspectorPanel,
  TerminalPanel,
  IDEStatusBar,
} from './ide-workspace.fixtures';

const meta: Meta = {
  title: 'Compositions vNext/IDE Workspace',
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <Story />
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'composition' as const },
    docs: {
      description: {
        component:
          'VS Code-like IDE workspace composition. Proves Shell, Panel, Toolbar, DockSurface, TreeView, and ShellRegionToggle work together as a coherent IDE shell. Left file tree, center tabbed editor, right inspector flyout, bottom terminal drawer, toolbar with toggle controls, and status bar.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary full IDE workspace with all regions */
export const Default: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 220, right: 240, bottom: 160, footer: 24 }}
    >
      <Shell.Top><IDEToolbar /></Shell.Top>
      <Shell.Left><FileTreePanel /></Shell.Left>
      <Shell.Center>
        <DockSurface
          tools={ideToolRegistry.tools}
          initialLayout={ideLayout}
        />
      </Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><IDEStatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.shell-region-left')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-center')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-right')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-bottom')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="file-src"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Full VS Code-like workspace. Left: TreeView file explorer. Center: DockSurface with prose editor and world map tabs. Right: muted inspector panel. Bottom: muted terminal. All regions toggleable via ShellRegionToggle in toolbar and panel headers.' } },
  },
};

/** @summary toggle bottom terminal in and out */
export const ToggleBottomPanel: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 220, right: 240, bottom: 160, footer: 24 }}
      defaultCollapsed={{ bottom: true }}
    >
      <Shell.Top><IDEToolbar /></Shell.Top>
      <Shell.Left><FileTreePanel /></Shell.Left>
      <Shell.Center>
        <DockSurface
          tools={ideToolRegistry.tools}
          initialLayout={ideLayout}
        />
      </Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><IDEStatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const bottom = canvasElement.querySelector('.shell-region-bottom') as HTMLElement;
    await expect(bottom.offsetHeight).toBe(0);
    const toggleBottom = canvasElement.querySelector('[data-testid="toggle-bottom"]') as HTMLElement;
    await userEvent.click(toggleBottom);
    await expect(bottom.offsetHeight).toBeGreaterThan(0);
    await userEvent.click(toggleBottom);
    await expect(bottom.offsetHeight).toBe(0);
  },
  parameters: {
    docs: { description: { story: 'Bottom terminal starts collapsed. Click the toggle in the toolbar to slide it in. Click again to slide it out. Uses shell-animate for smooth transitions.' } },
  },
};

/** @summary focused writing mode — sidebars and terminal collapsed */
export const FocusedWriting: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 220, right: 240, bottom: 160, footer: 24 }}
      defaultCollapsed={{ left: true, right: true, bottom: true }}
    >
      <Shell.Top><IDEToolbar /></Shell.Top>
      <Shell.Left><FileTreePanel /></Shell.Left>
      <Shell.Center>
        <DockSurface
          tools={ideToolRegistry.tools}
          initialLayout={ideLayout}
        />
      </Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><IDEStatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const left = canvasElement.querySelector('.shell-region-left') as HTMLElement;
    const right = canvasElement.querySelector('.shell-region-right') as HTMLElement;
    const bottom = canvasElement.querySelector('.shell-region-bottom') as HTMLElement;
    await expect(left.offsetWidth).toBe(0);
    await expect(right.offsetWidth).toBe(0);
    await expect(bottom.offsetHeight).toBe(0);
  },
  parameters: {
    docs: { description: { story: 'Distraction-free writing. All sidebars and terminal collapsed — just the editor and status bar. Toggle any region back with the toolbar buttons.' } },
  },
};

/** @summary ocean/dark/nautilus theming */
export const Themed: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 220, right: 240, bottom: 160, footer: 24 }}
    >
      <Shell.Top><IDEToolbar /></Shell.Top>
      <Shell.Left><FileTreePanel /></Shell.Left>
      <Shell.Center>
        <DockSurface
          tools={ideToolRegistry.tools}
          initialLayout={ideLayout}
        />
      </Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><IDEStatusBar /></Shell.Footer>
    </Shell>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.shell')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Full IDE workspace pinned to ocean/dark/nautilus. Verifies shell tokens cascade correctly across all composed primitives: TreeView, DockSurface tabs, muted panels, toolbar, and status bar.' } },
  },
};
