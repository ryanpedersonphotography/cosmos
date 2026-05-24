import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React, { useState } from 'react';
import { SplitSurface, Panel } from '@cosmos/shell-system';
import type { Layout } from 'react-resizable-panels';
import { constrainedSizes, nestedLayoutContent } from './split-surface.fixtures';

const meta: Meta<typeof SplitSurface> = {
  title: 'Primitives vNext/Shell System/SplitSurface',
  component: SplitSurface,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <div data-testid="split-surface-root" style={{ height: 400, width: '100%' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'N-pane resizable layout wrapping react-resizable-panels. Use for structural shell layout with nested splits. For a simple 2-pane local affordance, use Splitter instead.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof SplitSurface>;

/** @summary horizontal 2-pane split */
export const Horizontal: Story = {
  render: () => (
    <SplitSurface orientation="horizontal">
      <SplitSurface.Pane id="left" defaultSize={30}>
        <Panel><Panel.Header title="Left" /><Panel.Body><div data-testid="pane-left">Left pane</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="right">
        <Panel><Panel.Header title="Right" /><Panel.Body><div data-testid="pane-right">Right pane</div></Panel.Body></Panel>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="pane-left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-right"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Basic horizontal 2-pane split with 30/70 default sizes. The most common SplitSurface usage.' } },
  },
};

/** @summary vertical 2-pane split */
export const Vertical: Story = {
  render: () => (
    <SplitSurface orientation="vertical">
      <SplitSurface.Pane id="top" defaultSize={60}>
        <Panel><Panel.Header title="Top" /><Panel.Body><div data-testid="pane-top">Top pane</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="bottom">
        <Panel tone="muted"><Panel.Header title="Bottom" /><Panel.Body><div data-testid="pane-bottom">Bottom pane</div></Panel.Body></Panel>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  parameters: {
    docs: { description: { story: 'Vertical 2-pane split with 60/40 default sizes. Use for editor-over-terminal arrangements.' } },
  },
};

/** @summary nested horizontal + vertical split */
export const Nested: Story = {
  render: () => (
    <SplitSurface orientation="horizontal">
      <SplitSurface.Pane id="sidebar" defaultSize={30}>
        <Panel><Panel.Header title={nestedLayoutContent.outer.left} /><Panel.Body><div data-testid="pane-sidebar">{nestedLayoutContent.outer.left}</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="main">
        <SplitSurface orientation="vertical">
          <SplitSurface.Pane id="editor" defaultSize={70}>
            <Panel><Panel.Header title={nestedLayoutContent.inner.top} /><Panel.Body><div data-testid="pane-editor">{nestedLayoutContent.inner.top}</div></Panel.Body></Panel>
          </SplitSurface.Pane>
          <SplitSurface.Pane id="terminal">
            <Panel tone="muted"><Panel.Header title={nestedLayoutContent.inner.bottom} /><Panel.Body><div data-testid="pane-terminal">{nestedLayoutContent.inner.bottom}</div></Panel.Body></Panel>
          </SplitSurface.Pane>
        </SplitSurface>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="pane-sidebar"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-editor"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-terminal"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Horizontal outer split with vertical inner split. Tests nested SplitSurface composition for IDE-style layouts.' } },
  },
};

/** @summary panes with min/max size constraints */
export const Constrained: Story = {
  render: () => (
    <SplitSurface orientation="horizontal">
      <SplitSurface.Pane id="left" defaultSize={30} minSize={constrainedSizes.left.minSize} maxSize={constrainedSizes.left.maxSize}>
        <Panel><Panel.Header title="Constrained Left" /><Panel.Body><div data-testid="pane-left">Min {constrainedSizes.left.minSize}% / Max {constrainedSizes.left.maxSize}%</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="right" minSize={constrainedSizes.right.minSize}>
        <Panel><Panel.Header title="Constrained Right" /><Panel.Body><div data-testid="pane-right">Min {constrainedSizes.right.minSize}%</div></Panel.Body></Panel>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  parameters: {
    docs: { description: { story: 'Panes with minSize/maxSize constraints. Drag the separator to verify the constraints are enforced.' } },
  },
};

/** @summary collapsible pane collapsed to zero */
export const CollapsedPanel: Story = {
  render: () => (
    <SplitSurface orientation="horizontal">
      <SplitSurface.Pane id="sidebar" defaultSize={0} collapsible collapsedSize={0} minSize={15}>
        <Panel><Panel.Header title="Collapsed Sidebar" /><Panel.Body><div data-testid="pane-collapsed">Collapsed</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="main">
        <Panel><Panel.Header title="Main" /><Panel.Body><div data-testid="pane-main">Main takes full width when sidebar is collapsed</div></Panel.Body></Panel>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  parameters: {
    docs: { description: { story: 'Sidebar pane collapsed to zero width. Drag the edge to expand. Tests collapsible pane behavior.' } },
  },
};

/** @summary controlled layout with state persistence */
export const PersistedLayout: Story = {
  render: () => {
    const [layout, setLayout] = useState<Layout | undefined>(undefined);
    return (
      <SplitSurface orientation="horizontal" layout={layout} onLayoutChange={setLayout}>
        <SplitSurface.Pane id="left" defaultSize={40}>
          <Panel><Panel.Header title="Persisted Left" /><Panel.Body><div data-testid="pane-left">Resize and the layout state updates</div></Panel.Body></Panel>
        </SplitSurface.Pane>
        <SplitSurface.Pane id="right">
          <Panel><Panel.Header title="Persisted Right" /><Panel.Body><div data-testid="pane-right">Controlled mode</div></Panel.Body></Panel>
        </SplitSurface.Pane>
      </SplitSurface>
    );
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="pane-left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-right"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Controlled layout via React state. Simulates the localStorage persistence path where layout is saved and restored.' } },
  },
};

/** @summary themed split with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <SplitSurface orientation="horizontal">
      <SplitSurface.Pane id="left" defaultSize={30}>
        <Panel><Panel.Header title="Left" /><Panel.Body><div data-testid="pane-left">Ocean dark nautilus</div></Panel.Body></Panel>
      </SplitSurface.Pane>
      <SplitSurface.Pane id="right">
        <Panel><Panel.Header title="Right" /><Panel.Body><div data-testid="pane-right">Themed content</div></Panel.Body></Panel>
      </SplitSurface.Pane>
    </SplitSurface>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to separator chrome and panel surfaces.' } },
  },
};
