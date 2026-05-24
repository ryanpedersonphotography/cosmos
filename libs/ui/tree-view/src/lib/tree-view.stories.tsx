import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { TreeView } from '@cosmos/tree-view';
import { fileTreeNodes, deepNestedNodes, emptyNodes } from './tree-view.fixtures';

function renderTree({ getRootProps, visibleNodes }: Parameters<React.ComponentProps<typeof TreeView>['children']>[0]) {
  return (
    <ul
      {...getRootProps()}
      style={{ listStyle: 'none', padding: 0, margin: 0, fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}
    >
      {visibleNodes.map((flat) => (
        <li
          key={flat.node.id}
          {...flat.getItemProps()}
          data-testid={`node-${flat.node.id}`}
          style={{
            paddingLeft: flat.level * 16 + 8,
            paddingTop: 4,
            paddingBottom: 4,
            cursor: 'pointer',
            backgroundColor: flat.isSelected
              ? 'var(--shell-accent-color, rgba(59,130,246,0.2))'
              : flat.isFocused
                ? 'rgba(255,255,255,0.05)'
                : 'transparent',
            borderRadius: 'var(--shell-radius-input)',
          }}
        >
          <span style={{ marginRight: 4, display: 'inline-block', width: 16, opacity: 0.5 }}>
            {flat.isBranch ? (flat.isExpanded ? '▾' : '▸') : ' '}
          </span>
          {flat.node.label}
        </li>
      ))}
    </ul>
  );
}

const meta: Meta<typeof TreeView> = {
  title: 'Primitives vNext/UI/TreeView',
  component: TreeView,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'TreeView — headless, accessible tree for hierarchical data. Render-prop pattern: TreeView manages expand/collapse, keyboard nav (arrow keys, Home, End), selection, and ARIA tree semantics. Consumer renders nodes with full visual control.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof TreeView>;

/** @summary file tree with collapsed folders */
export const Default: Story = {
  render: () => (
    <TreeView nodes={fileTreeNodes} aria-label="File explorer">
      {renderTree}
    </TreeView>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="node-src"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="node-package-json"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[role="tree"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Default file tree with all folders collapsed. Click a folder to expand. Arrow keys navigate, Enter/Space toggle expand.' } },
  },
};

/** @summary pre-expanded folders */
export const Expanded: Story = {
  render: () => (
    <TreeView
      nodes={fileTreeNodes}
      defaultExpandedIds={new Set(['src', 'components'])}
      aria-label="File explorer (expanded)"
    >
      {renderTree}
    </TreeView>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="node-button"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="node-input"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'src/ and components/ pre-expanded via defaultExpandedIds. Leaf files are visible immediately.' } },
  },
};

/** @summary deep nesting */
export const DeepNested: Story = {
  render: () => (
    <TreeView
      nodes={deepNestedNodes}
      defaultExpandedIds={new Set(['world', 'continents', 'arethia', 'characters'])}
      aria-label="World tree"
    >
      {renderTree}
    </TreeView>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="node-capital"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="node-vasquez"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Deeply nested world-building tree. 4 levels deep with continents, cities, and characters. Tests indentation and nested expand state.' } },
  },
};

/** @summary empty tree */
export const Empty: Story = {
  render: () => (
    <TreeView nodes={emptyNodes} aria-label="Empty tree">
      {({ getRootProps, visibleNodes }) => (
        <ul {...getRootProps()} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {visibleNodes.length === 0 && (
            <li data-testid="empty-state" style={{ padding: '12px 16px', opacity: 0.5, fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}>
              No items
            </li>
          )}
        </ul>
      )}
    </TreeView>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="empty-state"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Empty tree with no nodes. Shows a placeholder message. Tests the zero-items edge case.' } },
  },
};

/** @summary keyboard navigation and selection */
export const KeyboardNav: Story = {
  render: () => (
    <TreeView
      nodes={fileTreeNodes}
      defaultExpandedIds={new Set(['src'])}
      aria-label="Keyboard navigation demo"
    >
      {renderTree}
    </TreeView>
  ),
  play: async ({ canvasElement }) => {
    const tree = canvasElement.querySelector('[role="tree"]') as HTMLElement;
    await expect(tree).not.toBeNull();
    const firstItem = canvasElement.querySelector('[role="treeitem"]') as HTMLElement;
    await expect(firstItem).not.toBeNull();
    firstItem.focus();
    await userEvent.keyboard('{ArrowDown}');
  },
  parameters: {
    docs: { description: { story: 'Keyboard navigation test. Focus the tree and use arrow keys to navigate. Up/Down moves between visible nodes. Left/Right collapses/expands. Home/End jumps to first/last.' } },
  },
};

/** @summary themed with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <TreeView
      nodes={fileTreeNodes}
      defaultExpandedIds={new Set(['src', 'components'])}
      aria-label="Themed file explorer"
    >
      {renderTree}
    </TreeView>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[role="tree"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'File tree pinned to ocean/dark/nautilus. Verifies shell token vars (--shell-fg-color, --shell-font-sans, --shell-accent-color) apply correctly to the headless tree rendering.' } },
  },
};
