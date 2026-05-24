import type { ReactNode } from 'react';

// ---------------------------------------------------------------------------
// Data model
// ---------------------------------------------------------------------------

/**
 * A single node in the tree data structure.
 *
 * `T` carries an optional payload for each node (e.g. metadata, icons).
 *
 * @public
 */
export interface TreeNode<T = unknown> {
  /** Stable, unique identifier for this node. */
  id: string;
  /** Human-readable label rendered by the consumer's `renderNode` callback. */
  label: string;
  /** Child nodes. An empty array or `undefined` means "leaf". */
  children?: TreeNode<T>[];
  /** Arbitrary per-node data passed through to `renderNode`. */
  data?: T;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/**
 * Externally-observable tree state produced by {@link useTreeView}.
 *
 * @public
 */
export interface TreeViewState {
  /** Set of node IDs that are currently expanded. */
  expandedIds: Set<string>;
  /** The ID of the node that currently has keyboard focus (`aria-activedescendant`). */
  focusedId: string | null;
  /** Set of node IDs that are currently selected. */
  selectedIds: Set<string>;
}

// ---------------------------------------------------------------------------
// Callbacks
// ---------------------------------------------------------------------------

/**
 * Invoked when a node is selected (clicked or Enter pressed).
 *
 * @public
 */
export type OnSelectNode = (nodeId: string) => void;

/**
 * Invoked when the full selected set changes (for controlled multi-select).
 *
 * @public
 */
export type OnSelectedIdsChange = (selectedIds: Set<string>) => void;

/**
 * Invoked when the expanded set changes (toggle, expand all, collapse all).
 *
 * @public
 */
export type OnExpandChange = (expandedIds: Set<string>) => void;

// ---------------------------------------------------------------------------
// Hook options / result
// ---------------------------------------------------------------------------

/**
 * Options for {@link useTreeView}.
 *
 * @public
 */
export interface UseTreeViewOptions<T = unknown> {
  /** The root nodes of the tree. */
  nodes: TreeNode<T>[];
  /** Controlled expanded set. Omit for uncontrolled (internally managed). */
  expandedIds?: Set<string>;
  /** Initial expanded set when uncontrolled. */
  defaultExpandedIds?: Set<string>;
  /** Fires when the expanded set changes. */
  onExpandChange?: OnExpandChange;
  /** Controlled selected set. Omit for uncontrolled. */
  selectedIds?: Set<string>;
  /** Initial selected set when uncontrolled. */
  defaultSelectedIds?: Set<string>;
  /** Fires when a node is selected (single id). */
  onSelect?: OnSelectNode;
  /** Fires when the full selected set changes (controlled multi-select). */
  onSelectedIdsChange?: OnSelectedIdsChange;
  /** Allow multiple selection. @defaultValue false */
  multiSelect?: boolean;
}

/**
 * Props to spread on a tree-item element for a given node.
 *
 * @public
 */
export interface TreeItemProps {
  id: string;
  ref: (el: HTMLElement | null) => void;
  role: 'treeitem';
  tabIndex: number;
  'aria-expanded'?: boolean;
  'aria-selected': boolean;
  'aria-level': number;
  'aria-setsize': number;
  'aria-posinset': number;
  onClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

/**
 * Props to spread on the root `<ul role="tree">` element.
 *
 * @public
 */
export interface TreeRootProps {
  role: 'tree';
  'aria-label'?: string;
  'aria-multiselectable'?: boolean;
}

/**
 * A flattened (visible) node with computed props, returned by {@link UseTreeViewResult}.
 *
 * @public
 */
export interface FlatTreeNode<T = unknown> {
  /** The original tree node. */
  node: TreeNode<T>;
  /** Depth in the tree (0-based). */
  level: number;
  /** Whether this node is currently expanded. */
  isExpanded: boolean;
  /** Whether this node is a branch (has children). */
  isBranch: boolean;
  /** Whether this node is currently selected. */
  isSelected: boolean;
  /** Whether this node currently has keyboard focus. */
  isFocused: boolean;
  /** Position in parent (1-based). */
  posInSet: number;
  /** Total siblings count. */
  setSize: number;
  /** Props to spread on the tree-item element. */
  getItemProps: () => TreeItemProps;
}

/**
 * Return shape of {@link useTreeView}.
 *
 * @public
 */
export interface UseTreeViewResult<T = unknown> {
  /** Props to spread on the root `<ul>` element. */
  getRootProps: (props?: { 'aria-label'?: string }) => TreeRootProps;
  /** Flattened list of currently visible nodes with computed props. */
  visibleNodes: FlatTreeNode<T>[];
  /** Current tree state. */
  state: TreeViewState;
  /** Expand a specific node. */
  expand: (nodeId: string) => void;
  /** Collapse a specific node. */
  collapse: (nodeId: string) => void;
  /** Toggle a specific node's expanded state. */
  toggle: (nodeId: string) => void;
  /** Expand all branch nodes. */
  expandAll: () => void;
  /** Collapse all branch nodes. */
  collapseAll: () => void;
  /** Select a node. */
  select: (nodeId: string) => void;
  /** Set keyboard focus to a node. */
  focus: (nodeId: string) => void;
}

// ---------------------------------------------------------------------------
// Render-prop component types
// ---------------------------------------------------------------------------

/**
 * Props for the `<TreeView>` render-prop component.
 *
 * @public
 */
export interface TreeViewProps<T = unknown> extends UseTreeViewOptions<T> {
  /** Optional aria-label for the root tree element. */
  'aria-label'?: string;
  /** Render callback receiving the flat list and tree API. */
  children: (result: UseTreeViewResult<T>) => ReactNode;
}
