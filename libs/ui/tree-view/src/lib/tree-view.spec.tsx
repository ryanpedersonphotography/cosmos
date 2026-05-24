import { render, screen, fireEvent } from '@testing-library/react';
import { TreeView } from './tree-view';
import { useTreeView } from './use-tree-view';
import { renderHook, act } from '@testing-library/react';
import type { TreeNode } from './types';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const sampleNodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'button', label: 'Button.tsx' },
          { id: 'input', label: 'Input.tsx' },
        ],
      },
      { id: 'index', label: 'index.ts' },
    ],
  },
  { id: 'readme', label: 'README.md' },
];

// ---------------------------------------------------------------------------
// useTreeView hook tests
// ---------------------------------------------------------------------------

describe('useTreeView', () => {
  it('returns only root-level visible nodes when nothing is expanded', () => {
    const { result } = renderHook(() => useTreeView({ nodes: sampleNodes }));
    expect(result.current.visibleNodes).toHaveLength(2);
    expect(result.current.visibleNodes[0].node.id).toBe('src');
    expect(result.current.visibleNodes[1].node.id).toBe('readme');
  });

  it('expands a branch to reveal children', () => {
    const { result } = renderHook(() => useTreeView({ nodes: sampleNodes }));
    act(() => result.current.expand('src'));
    expect(result.current.visibleNodes).toHaveLength(4); // src, components, index, readme
    expect(result.current.visibleNodes[1].node.id).toBe('components');
  });

  it('collapses a branch to hide children', () => {
    const { result } = renderHook(() =>
      useTreeView({ nodes: sampleNodes, defaultExpandedIds: new Set(['src']) }),
    );
    expect(result.current.visibleNodes).toHaveLength(4);
    act(() => result.current.collapse('src'));
    expect(result.current.visibleNodes).toHaveLength(2);
  });

  it('toggles expansion', () => {
    const { result } = renderHook(() => useTreeView({ nodes: sampleNodes }));
    act(() => result.current.toggle('src'));
    expect(result.current.state.expandedIds.has('src')).toBe(true);
    act(() => result.current.toggle('src'));
    expect(result.current.state.expandedIds.has('src')).toBe(false);
  });

  it('expandAll expands every branch', () => {
    const { result } = renderHook(() => useTreeView({ nodes: sampleNodes }));
    act(() => result.current.expandAll());
    // src, components, button, input, index, readme
    expect(result.current.visibleNodes).toHaveLength(6);
  });

  it('collapseAll collapses everything', () => {
    const { result } = renderHook(() =>
      useTreeView({
        nodes: sampleNodes,
        defaultExpandedIds: new Set(['src', 'components']),
      }),
    );
    act(() => result.current.collapseAll());
    expect(result.current.visibleNodes).toHaveLength(2);
  });

  it('selects a node', () => {
    const onSelect = vi.fn();
    const { result } = renderHook(() =>
      useTreeView({ nodes: sampleNodes, onSelect }),
    );
    act(() => result.current.select('readme'));
    expect(result.current.state.selectedIds.has('readme')).toBe(true);
    expect(onSelect).toHaveBeenCalledWith('readme');
  });

  it('supports multi-select', () => {
    const { result } = renderHook(() =>
      useTreeView({ nodes: sampleNodes, multiSelect: true }),
    );
    act(() => result.current.select('readme'));
    act(() => result.current.select('src'));
    expect(result.current.state.selectedIds.size).toBe(2);
  });

  it('sets isBranch correctly', () => {
    const { result } = renderHook(() => useTreeView({ nodes: sampleNodes }));
    expect(result.current.visibleNodes[0].isBranch).toBe(true); // src
    expect(result.current.visibleNodes[1].isBranch).toBe(false); // readme
  });

  it('computes aria-level (1-based)', () => {
    const { result } = renderHook(() =>
      useTreeView({
        nodes: sampleNodes,
        defaultExpandedIds: new Set(['src', 'components']),
      }),
    );
    const levels = result.current.visibleNodes.map(
      (n) => n.getItemProps()['aria-level'],
    );
    // src=1, components=2, button=3, input=3, index=2, readme=1
    expect(levels).toEqual([1, 2, 3, 3, 2, 1]);
  });
});

// ---------------------------------------------------------------------------
// <TreeView> component tests
// ---------------------------------------------------------------------------

describe('TreeView component', () => {
  it('renders a tree role element', () => {
    render(
      <TreeView nodes={sampleNodes} aria-label="Test tree">
        {({ getRootProps, visibleNodes }) => (
          <ul {...getRootProps()}>
            {visibleNodes.map((flat) => (
              <li key={flat.node.id} {...flat.getItemProps()}>
                {flat.node.label}
              </li>
            ))}
          </ul>
        )}
      </TreeView>,
    );
    expect(screen.getByRole('tree').getAttribute('aria-label')).toBe(
      'Test tree',
    );
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
  });

  it('expands a branch on click', () => {
    render(
      <TreeView nodes={sampleNodes}>
        {({ getRootProps, visibleNodes }) => (
          <ul {...getRootProps()}>
            {visibleNodes.map((flat) => (
              <li key={flat.node.id} {...flat.getItemProps()}>
                {flat.node.label}
              </li>
            ))}
          </ul>
        )}
      </TreeView>,
    );
    fireEvent.click(screen.getByText('src'));
    // After expanding src: src, components, index, readme
    expect(screen.getAllByRole('treeitem')).toHaveLength(4);
  });

  it('navigates with ArrowDown', () => {
    render(
      <TreeView nodes={sampleNodes}>
        {({ getRootProps, visibleNodes }) => (
          <ul {...getRootProps()}>
            {visibleNodes.map((flat) => (
              <li key={flat.node.id} {...flat.getItemProps()}>
                {flat.node.label}
              </li>
            ))}
          </ul>
        )}
      </TreeView>,
    );
    const srcItem = screen.getByText('src');
    fireEvent.keyDown(srcItem, { key: 'ArrowDown' });
    // Focus should move to readme (tabIndex 0)
    const readmeItem = screen
      .getByText('README.md')
      .closest('[role="treeitem"]');
    expect(readmeItem?.getAttribute('tabindex')).toBe('0');
  });
});
