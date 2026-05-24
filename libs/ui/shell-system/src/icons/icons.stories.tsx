import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import {
  Gear, Kebab, ChevronDown, ChevronRight, Close,
  Plus, Refresh, DragHandle, Folder, Info, Play,
} from '@cosmos/shell-system';
import { iconEntries } from './icons.fixtures';

const iconMap: Record<string, React.FC<React.SVGAttributes<SVGSVGElement>>> = {
  Gear, Kebab, ChevronDown, ChevronRight, Close,
  Plus, Refresh, DragHandle, Folder, Info, Play,
};

const meta: Meta = {
  title: 'Primitives vNext/Shell System/Icons',
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component: '11 inline-SVG icons sized via tokens and colored via currentColor. Use in PanelAction, Toolbar.Item, and inline markers.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary all 11 icons in a grid */
export const Gallery: Story = {
  render: () => (
    <div data-testid="icon-gallery" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {iconEntries.map(({ name }) => {
        const Icon = iconMap[name];
        return (
          <span key={name} data-testid={`icon-${name.toLowerCase()}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}>
            <Icon /> {name}
          </span>
        );
      })}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="icon-gallery"]')?.children.length).toBe(11);
  },
  parameters: {
    docs: { description: { story: 'All 11 shell-system icons rendered with labels. Icons inherit currentColor and size from tokens.' } },
  },
};

/** @summary icons at different sizes */
export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'end', gap: 24 }}>
      {[12, 16, 20, 24, 32].map((size) => (
        <span key={size} style={{ fontSize: size, color: 'var(--shell-fg-color)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Info /> {size}px
        </span>
      ))}
    </div>
  ),
  parameters: {
    docs: { description: { story: 'Icons at 12-32px font sizes. Icons scale with the parent font size via 1em width/height.' } },
  },
};

/** @summary themed icons with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: 'var(--shell-fg-color)' }}>
      {iconEntries.map(({ name }) => {
        const Icon = iconMap[name];
        return <span key={name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--shell-text-sm)' }}><Icon /> {name}</span>;
      })}
    </div>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus. Icons inherit color from the theme via currentColor.' } },
  },
};
