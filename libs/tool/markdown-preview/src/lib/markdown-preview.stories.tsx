import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { MarkdownPreviewComponent } from './markdown-preview-component';
import { basicMarkdown, codeAndTablesMarkdown, longMarkdown } from './markdown-preview.fixtures';

const meta: Meta<typeof MarkdownPreviewComponent> = {
  title: 'Tools vNext/MarkdownPreview',
  component: MarkdownPreviewComponent,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <div data-testid="markdown-root" style={{ height: 500, width: '100%' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Split-pane markdown editor and preview wrapping react-markdown. Left pane is a textarea, right pane renders live preview. State persists via useVersionedStorage.' } },
  },
};
export default meta;
type Story = StoryObj<typeof MarkdownPreviewComponent>;

/** @summary empty markdown editor */
export const Empty: Story = {
  args: { params: { instanceId: 'story-empty' } },
  play: async ({ canvasElement }) => { await expect(canvasElement.querySelector('[data-testid="markdown-root"]')).not.toBeNull(); },
  parameters: { docs: { description: { story: 'Empty editor and preview. Type markdown in the left pane to see live rendering.' } } },
};

/** @summary basic markdown content */
export const BasicMarkdown: Story = {
  args: { params: { instanceId: 'story-basic', initialSource: basicMarkdown } },
  parameters: { docs: { description: { story: 'Pre-filled with headings, bold, italic, links, and lists.' } } },
};

/** @summary code blocks and tables */
export const CodeAndTables: Story = {
  args: { params: { instanceId: 'story-code', initialSource: codeAndTablesMarkdown } },
  parameters: { docs: { description: { story: 'Fenced code blocks and tables. Tests code highlighting and table rendering.' } } },
};

/** @summary long content with scrolling */
export const LongContent: Story = {
  args: { params: { instanceId: 'story-long', initialSource: longMarkdown } },
  parameters: { docs: { description: { story: '30 sections of markdown. Tests scroll behavior in both editor and preview panes.' } } },
};

/** @summary themed markdown preview */
export const Themed: Story = {
  args: { params: { instanceId: 'story-themed', initialSource: basicMarkdown } },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on editor, preview, and code blocks.' } } },
};
