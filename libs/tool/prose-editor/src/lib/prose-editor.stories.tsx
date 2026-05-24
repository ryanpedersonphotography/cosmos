import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';
import { CommandRegistryProvider, createCommandRegistry } from '@cosmos/shell-system';
import { ProseEditorComponent } from './prose-editor-component';
import { emptyDocParams, titledDocParams, sceneDocParams } from './prose-editor.fixtures';

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta<typeof ProseEditorComponent> = {
  title: 'Tools vNext/ProseEditor',
  component: ProseEditorComponent,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <div data-testid="prose-editor-root" className="shell-theme-default shell-mode-dark shell-style-voyager" style={{ height: 600, width: '100%' }}>
          <Story />
        </div>
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Rich text editor wrapping @tiptap. Supports document titles, entity mentions, slash commands, and word count.' } },
  },
};
export default meta;
type Story = StoryObj<typeof ProseEditorComponent>;

/** @summary empty document with placeholder */
export const EmptyDocument: Story = {
  args: { params: emptyDocParams },
  play: async ({ canvasElement }) => { await expect(canvasElement.querySelector('[data-testid="prose-editor-root"]')).not.toBeNull(); },
  parameters: { docs: { description: { story: 'Blank document with placeholder text. Start typing to create content.' } } },
};

/** @summary document with title */
export const WithTitle: Story = {
  args: { params: titledDocParams },
  parameters: { docs: { description: { story: 'Document with a title header. Titles appear above the editor content.' } } },
};

/** @summary scene document */
export const SceneDocument: Story = {
  args: { params: sceneDocParams },
  parameters: { docs: { description: { story: 'Scene-specific document with scene title. Use for individual narrative scene editing.' } } },
};

/** @summary themed prose editor */
export const Themed: Story = {
  args: { params: titledDocParams },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on editor chrome and text area.' } } },
};
