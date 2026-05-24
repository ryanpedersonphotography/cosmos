import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { Shell, Toolbar, useMode } from '@cosmos/shell-system';
import {
  AppToolbar,
  NavigatorPanel,
  EditorPanel,
  InspectorPanel,
  TerminalPanel,
  StatusBar,
  ToggleToolbar,
  sampleModes,
} from './shell.fixtures';

function ModeToolbar() {
  const { activeMode, setActiveMode } = useMode();
  return (
    <Toolbar>
      <Toolbar.Item data-testid="mode-writing" onClick={() => setActiveMode('writing')} disabled={activeMode === 'writing'} active={activeMode === 'writing'}>
        Writing
      </Toolbar.Item>
      <Toolbar.Item data-testid="mode-debugging" onClick={() => setActiveMode('debugging')} disabled={activeMode === 'debugging'} active={activeMode === 'debugging'}>
        Debugging
      </Toolbar.Item>
      <Toolbar.Spacer />
      <Toolbar.Label data-testid="active-mode">Mode: {activeMode ?? 'none'}</Toolbar.Label>
    </Toolbar>
  );
}

const meta: Meta<typeof Shell> = {
  title: 'Primitives vNext/Shell System/Shell',
  component: Shell,
  tags: ['candidate', '!autodocs'],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Shell — the 6-region IDE-style layout container. Regions: Top (toolbar), Left (navigator), Center (editor), Right (inspector), Bottom (terminal/output), Footer (status bar). Supports controlled/uncontrolled sizes, collapsible regions, draggable edge resizers, named layout modes, and three-axis appearance (theme x mode x style).',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Shell>;

/** @summary full IDE workspace with all 6 regions */
export const Default: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 150, footer: 24 }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.shell-region-top')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-left')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-center')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-right')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-bottom')).not.toBeNull();
    await expect(canvasElement.querySelector('.shell-region-footer')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Full IDE workspace with all 6 regions populated. Three-axis appearance is controlled by the Storybook globals toolbar (theme, mode, style). shell-animate enables smooth transitions.' } },
  },
};

/** @summary interactive region toggling via ShellRegionToggle */
export const InteractiveToggle: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 150, footer: 24 }}
    >
      <Shell.Top><ToggleToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const leftRegion = canvasElement.querySelector('.shell-region-left') as HTMLElement;
    await expect(leftRegion.offsetWidth).toBeGreaterThan(0);
    const toggleLeft = canvasElement.querySelector('[data-testid="toggle-left"]') as HTMLElement;
    await userEvent.click(toggleLeft);
    await expect(leftRegion.offsetWidth).toBe(0);
    await userEvent.click(toggleLeft);
    await expect(leftRegion.offsetWidth).toBeGreaterThan(0);
  },
  parameters: {
    docs: { description: { story: 'ShellRegionToggle in the toolbar and panel headers toggles regions. Chevron icons update with collapsed state. aria-pressed tracks visibility. Panel.Header actions show the canonical toggle pattern.' } },
  },
};

/** @summary collapsed sidebars, center takes full width */
export const CollapsedSidebars: Story = {
  render: () => (
    <Shell
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 0, footer: 24 }}
      defaultCollapsed={{ left: true, right: true }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const left = canvasElement.querySelector('.shell-region-left') as HTMLElement;
    const right = canvasElement.querySelector('.shell-region-right') as HTMLElement;
    await expect(left.offsetWidth).toBe(0);
    await expect(right.offsetWidth).toBe(0);
  },
  parameters: {
    docs: { description: { story: 'Both sidebars collapsed. Center editor takes full width. Regions are hidden but remain mounted — toggle them back without losing state.' } },
  },
};

/** @summary writing layout: bottom terminal visible, right hidden */
export const WithBottomPanel: Story = {
  render: () => (
    <Shell
      defaultSizes={{ top: 36, left: 200, right: 0, bottom: 180, footer: 24 }}
      defaultCollapsed={{ right: true }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const bottom = canvasElement.querySelector('.shell-region-bottom') as HTMLElement;
    await expect(bottom).not.toBeNull();
    await expect(bottom.offsetHeight).toBeGreaterThan(0);
  },
  parameters: {
    docs: { description: { story: 'Bottom terminal panel visible with muted tone. Right sidebar collapsed. Common layout for compile output or command console.' } },
  },
};

/** @summary edge resize handles with data attributes */
export const Resizable: Story = {
  render: () => (
    <Shell
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 150, footer: 24 }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const edges = canvasElement.querySelectorAll('.shell-edge');
    await expect(edges.length).toBeGreaterThan(0);
    const leftEdge = canvasElement.querySelector('.shell-edge[data-region="left"]');
    await expect(leftEdge).not.toBeNull();
    await expect(leftEdge!.getAttribute('data-axis')).toBe('x');
    const bottomEdge = canvasElement.querySelector('.shell-edge[data-region="bottom"]');
    await expect(bottomEdge).not.toBeNull();
    await expect(bottomEdge!.getAttribute('data-axis')).toBe('y');
  },
  parameters: {
    docs: { description: { story: 'Full layout with draggable resize edge handles between every region. Left/right edges have data-axis="x", bottom edge has data-axis="y". Drag to resize; double-click to collapse.' } },
  },
};

/** @summary named mode switching (writing vs debugging) */
export const NamedModes: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 0, footer: 24 }}
      modes={sampleModes}
      defaultActiveMode="writing"
    >
      <Shell.Top><ModeToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const modeLabel = canvasElement.querySelector('[data-testid="active-mode"]');
    await expect(modeLabel).not.toBeNull();
    await expect(modeLabel!.textContent).toContain('writing');
    const debugBtn = canvasElement.querySelector('[data-testid="mode-debugging"]') as HTMLElement;
    await userEvent.click(debugBtn);
    await expect(modeLabel!.textContent).toContain('debugging');
  },
  parameters: {
    docs: { description: { story: 'Named layout modes via useMode(). Writing mode collapses right + bottom for distraction-free editing. Debugging mode shows all regions. Mode buttons use Toolbar.Item with active state.' } },
  },
};

/** @summary pseudo-states on resize handles */
export const HandleStates: Story = {
  render: () => (
    <Shell
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 150, footer: 24 }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  parameters: {
    pseudo: {
      hover: '.shell-edge[data-region="left"]',
      focus: '.shell-edge[data-region="left"]',
    },
    docs: { description: { story: 'Pseudo-states on the left edge resize handle. Shows hover highlight and focus ring for accessibility verification. Resize handles are keyboard-accessible.' } },
  },
};

/** @summary ocean/dark/nautilus theming */
export const Themed: Story = {
  render: () => (
    <Shell
      className="shell-animate"
      defaultSizes={{ top: 36, left: 200, right: 240, bottom: 150, footer: 24 }}
    >
      <Shell.Top><AppToolbar /></Shell.Top>
      <Shell.Left><NavigatorPanel /></Shell.Left>
      <Shell.Center><EditorPanel /></Shell.Center>
      <Shell.Right><InspectorPanel /></Shell.Right>
      <Shell.Bottom><TerminalPanel /></Shell.Bottom>
      <Shell.Footer><StatusBar /></Shell.Footer>
    </Shell>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.shell')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Full 6-region shell pinned to ocean/dark/nautilus via globals. CosmosStoryProvider applies the theme classes — Shell itself carries no theme classes, only shell-animate.' } },
  },
};
