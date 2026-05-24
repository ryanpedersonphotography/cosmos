import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { Panel, PanelAction, Info, Gear, Plus, Refresh } from '@cosmos/shell-system';
import { sampleActions } from './panel.fixtures';

const meta: Meta<typeof Panel> = {
  title: 'Primitives vNext/Shell System/Panel',
  component: Panel,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Chrome container for shell regions and standalone surfaces. Compound component with Panel.Header (title, icon, actions) and Panel.Body (content area with optional flush/noScroll). Three tones: default, muted, accent.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Panel>;

/** @summary default tone panel */
export const Default: Story = {
  render: () => (
    <Panel tone="default">
      <Panel.Header title="Explorer" />
      <Panel.Body><div data-testid="panel-body">Panel body content goes here.</div></Panel.Body>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="panel-body"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Default tone panel with header and body. The standard chrome for shell regions.' } },
  },
};

/** @summary muted tone for secondary surfaces */
export const Muted: Story = {
  render: () => (
    <Panel tone="muted">
      <Panel.Header title="Output" />
      <Panel.Body><pre data-testid="panel-body" style={{ margin: 0, fontFamily: 'var(--shell-font-mono)', fontSize: 'var(--shell-text-sm)' }}>Build completed successfully.</pre></Panel.Body>
    </Panel>
  ),
  parameters: {
    docs: { description: { story: 'Muted tone for secondary/output surfaces like terminals and logs.' } },
  },
};

/** @summary accent tone for emphasis */
export const Accent: Story = {
  render: () => (
    <Panel tone="accent">
      <Panel.Header title="Important Notice" />
      <Panel.Body><div data-testid="panel-body">This panel uses the accent tone for emphasis.</div></Panel.Body>
    </Panel>
  ),
  parameters: {
    docs: { description: { story: 'Accent tone for panels that need visual emphasis or attention.' } },
  },
};

/** @summary header with icon and action buttons */
export const WithActions: Story = {
  render: () => (
    <Panel>
      <Panel.Header title="Files" icon={<Info />} actions={sampleActions} />
      <Panel.Body><div data-testid="panel-body">Panel with multiple header actions.</div></Panel.Body>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="action-add"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="action-settings"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Header with icon and PanelAction buttons (Add, Refresh, Settings). Actions slot accepts any ReactNode.' } },
  },
};

/** @summary flush body removes padding */
export const FlushBody: Story = {
  render: () => (
    <Panel>
      <Panel.Header title="Canvas" />
      <Panel.Body flush>
        <div
          data-testid="panel-body"
          style={{
            width: '100%',
            height: 200,
            background: 'repeating-conic-gradient(#808080 0% 25%, transparent 0% 50%) 50% / 20px 20px',
          }}
        />
      </Panel.Body>
    </Panel>
  ),
  parameters: {
    docs: { description: { story: 'Flush body removes padding so content fills edge-to-edge. Use for canvases, maps, and embedded tools.' } },
  },
};

/** @summary noScroll body prevents overflow */
export const NoScrollBody: Story = {
  render: () => (
    <div style={{ height: 200 }}>
      <Panel>
        <Panel.Header title="Fixed Content" />
        <Panel.Body flush noScroll>
          <div
            data-testid="panel-body"
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, rgba(100,100,255,0.1), rgba(255,100,100,0.1))',
            }}
          >
            Content fills the panel — no scroll.
          </div>
        </Panel.Body>
      </Panel>
    </div>
  ),
  parameters: {
    docs: { description: { story: 'Flush + noScroll body fills available space without overflow. Use for fixed-size content like split panes.' } },
  },
};

/** @summary themed panel with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <Panel>
      <Panel.Header title="Files" icon={<Info />} actions={sampleActions} />
      <Panel.Body><div data-testid="panel-body">Ocean dark nautilus themed panel.</div></Panel.Body>
    </Panel>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to panel chrome, header, and body.' } },
  },
};
