import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React, { useState } from 'react';
import { Splitter } from '@cosmos/shell-system';
import { defaultPosition, constrainedRange, paneLabels } from './splitter.fixtures';

function HorizontalSplitterDemo({
  initial = defaultPosition,
  min,
  max,
  leftLabel = paneLabels.left,
  rightLabel = paneLabels.right,
}: {
  initial?: number;
  min?: number;
  max?: number;
  leftLabel?: string;
  rightLabel?: string;
}) {
  const [size, setSize] = useState(initial);
  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <div
        data-testid="pane-left"
        style={{
          width: size,
          flexShrink: 0,
          padding: 16,
          background: 'var(--shell-bg-2-color)',
          color: 'var(--shell-fg-color)',
          fontFamily: 'var(--shell-font-sans)',
          fontSize: 'var(--shell-text-md)',
        }}
      >
        {leftLabel}
      </div>
      <Splitter
        axis="x"
        initial={initial}
        min={min}
        max={max}
        onChange={setSize}
        aria-label="Resize panes"
        data-testid="splitter-handle"
      />
      <div
        data-testid="pane-right"
        style={{
          flex: 1,
          padding: 16,
          background: 'var(--shell-bg-1-color)',
          color: 'var(--shell-fg-color)',
          fontFamily: 'var(--shell-font-sans)',
          fontSize: 'var(--shell-text-md)',
        }}
      >
        {rightLabel}
      </div>
    </div>
  );
}

function VerticalSplitterDemo() {
  const [size, setSize] = useState(defaultPosition);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        data-testid="pane-top"
        style={{
          height: size,
          flexShrink: 0,
          padding: 16,
          background: 'var(--shell-bg-2-color)',
          color: 'var(--shell-fg-color)',
        }}
      >
        {paneLabels.top}
      </div>
      <Splitter
        axis="y"
        initial={defaultPosition}
        onChange={setSize}
        aria-label="Resize panes"
        data-testid="splitter-handle"
      />
      <div
        data-testid="pane-bottom"
        style={{
          flex: 1,
          padding: 16,
          background: 'var(--shell-bg-1-color)',
          color: 'var(--shell-fg-color)',
        }}
      >
        {paneLabels.bottom}
      </div>
    </div>
  );
}

const meta: Meta<typeof Splitter> = {
  title: 'Primitives vNext/Shell System/Splitter',
  component: Splitter,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <div data-testid="splitter-root" style={{ height: 400, width: '100%' }}>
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
          'Accessible 2-pane resizable divider wrapping react-resizable-layout. Renders only the drag handle — the consumer manages pane sizing via onChange. For N-pane structural layout, use SplitSurface instead.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Splitter>;

/** @summary horizontal 2-pane splitter */
export const Default: Story = {
  render: () => <HorizontalSplitterDemo />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="pane-left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-right"]')).not.toBeNull();
    const handle = canvasElement.querySelector('[data-testid="splitter-handle"]');
    await expect(handle).not.toBeNull();
    await expect(handle?.getAttribute('role')).toBe('separator');
  },
  parameters: {
    docs: { description: { story: 'Basic horizontal splitter with left/right panes. The handle is keyboard-focusable and has role="separator".' } },
  },
};

/** @summary vertical splitter with top/bottom panes */
export const Vertical: Story = {
  render: () => <VerticalSplitterDemo />,
  parameters: {
    docs: { description: { story: 'Vertical splitter with top/bottom panes. Uses axis="y" for vertical resize direction.' } },
  },
};

/** @summary drag constrained to min/max range */
export const MinMax: Story = {
  render: () => (
    <HorizontalSplitterDemo
      initial={defaultPosition}
      min={constrainedRange.min}
      max={constrainedRange.max}
      leftLabel={`Left (min ${constrainedRange.min}px)`}
      rightLabel={`Right (max left at ${constrainedRange.max}px)`}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="pane-left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="pane-right"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Splitter with min/max constraints. Drag is clamped to the 100-400px range.' } },
  },
};

/** @summary one pane collapsed to minimum */
export const Collapsed: Story = {
  render: () => (
    <HorizontalSplitterDemo
      initial={constrainedRange.min}
      min={constrainedRange.min}
      max={constrainedRange.max}
      leftLabel="Collapsed"
      rightLabel="Takes most space"
    />
  ),
  parameters: {
    docs: { description: { story: 'Left pane initialized at minimum width (collapsed). Drag right to expand.' } },
  },
};

/** @summary handle hover/focus/active visual states */
export const HandleStates: Story = {
  render: () => <HorizontalSplitterDemo />,
  parameters: {
    pseudo: {
      hover: '[data-testid="splitter-handle"]',
      focus: '[data-testid="splitter-handle"]',
    },
    docs: { description: { story: 'Handle with forced hover and focus pseudo-states. Verifies visual feedback for interaction chrome.' } },
  },
};

/** @summary themed splitter with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => <HorizontalSplitterDemo />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to the splitter handle and surrounding surfaces.' } },
  },
};
