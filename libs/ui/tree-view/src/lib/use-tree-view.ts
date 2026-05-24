import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  FlatTreeNode,
  TreeItemProps,
  TreeNode,
  TreeRootProps,
  UseTreeViewOptions,
  UseTreeViewResult,
} from './types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Collect every branch-node ID in the tree. */
function collectBranchIds<T>(nodes: TreeNode<T>[]): string[] {
  const ids: string[] = [];
  const walk = (list: TreeNode<T>[]) => {
    for (const node of list) {
      if (node.children && node.children.length > 0) {
        ids.push(node.id);
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return ids;
}

/** Build a child-to-parent map for the entire tree. */
function buildParentMap<T>(nodes: TreeNode<T>[]): Map<string, string | null> {
  const map = new Map<string, string | null>();
  const walk = (list: TreeNode<T>[], parentId: string | null) => {
    for (const node of list) {
      map.set(node.id, parentId);
      if (node.children) {
        walk(node.children, node.id);
      }
    }
  };
  walk(nodes, null);
  return map;
}

// ---------------------------------------------------------------------------
// Flatten
// ---------------------------------------------------------------------------

interface FlatEntry<T> {
  node: TreeNode<T>;
  level: number;
  posInSet: number;
  setSize: number;
}

function flattenVisible<T>(
  nodes: TreeNode<T>[],
  expandedIds: Set<string>,
  level = 0,
): FlatEntry<T>[] {
  const result: FlatEntry<T>[] = [];
  const setSize = nodes.length;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    result.push({ node, level, posInSet: i + 1, setSize });
    const isBranch = node.children && node.children.length > 0;
    if (isBranch && expandedIds.has(node.id)) {
      result.push(...flattenVisible(node.children!, expandedIds, level + 1));
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Headless tree-view hook.
 *
 * Manages expand/collapse, keyboard navigation (arrow keys, Home, End,
 * Enter, Space), and selection state. Returns props-getters and a flat
 * list of visible nodes the consumer maps to their own JSX.
 *
 * Composes with shell-system's `useDisclosure` pattern (the same
 * controlled/uncontrolled convention for `expandedIds`).
 *
 * @public
 */
export function useTreeView<T = unknown>(
  options: UseTreeViewOptions<T>,
): UseTreeViewResult<T> {
  const {
    nodes,
    expandedIds: controlledExpanded,
    defaultExpandedIds,
    onExpandChange,
    selectedIds: controlledSelected,
    defaultSelectedIds,
    onSelect,
    onSelectedIdsChange,
    multiSelect = false,
  } = options;

  // -- Item ref map for DOM focus management --
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());

  // -- Expanded state (controlled / uncontrolled) --
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(
    () => defaultExpandedIds ?? new Set(),
  );
  const expanded = controlledExpanded ?? internalExpanded;

  const setExpanded = useCallback(
    (next: Set<string> | ((prev: Set<string>) => Set<string>)) => {
      const nextVal =
        typeof next === 'function'
          ? next(controlledExpanded ?? internalExpanded)
          : next;
      if (!controlledExpanded) {
        setInternalExpanded(nextVal);
      }
      onExpandChange?.(nextVal);
    },
    [controlledExpanded, internalExpanded, onExpandChange],
  );

  // -- Selected state (controlled / uncontrolled) --
  const [internalSelected, setInternalSelected] = useState<Set<string>>(
    () => defaultSelectedIds ?? new Set(),
  );
  const selected = controlledSelected ?? internalSelected;

  // -- Focused state (always internal, defaults to first node) --
  const [focusedId, setFocusedId] = useState<string | null>(() =>
    nodes.length > 0 ? nodes[0].id : null,
  );

  // -- Derived structures --
  const parentMap = useMemo(() => buildParentMap(nodes), [nodes]);

  const flatList = useMemo(
    () => flattenVisible(nodes, expanded),
    [nodes, expanded],
  );

  // A ref keeps the flat list accessible in callbacks without stale closures.
  const flatListRef = useRef(flatList);
  flatListRef.current = flatList;

  // -- Actions --
  const expand = useCallback(
    (id: string) => setExpanded((prev) => new Set([...prev, id])),
    [setExpanded],
  );

  const collapse = useCallback(
    (id: string) =>
      setExpanded((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      }),
    [setExpanded],
  );

  const toggle = useCallback(
    (id: string) =>
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [setExpanded],
  );

  const expandAll = useCallback(() => {
    setExpanded(new Set(collectBranchIds(nodes)));
  }, [nodes, setExpanded]);

  const collapseAll = useCallback(() => {
    setExpanded(new Set());
  }, [setExpanded]);

  const select = useCallback(
    (id: string) => {
      const computeNext = (prev: Set<string>) => {
        if (multiSelect) {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        }
        return new Set([id]);
      };

      if (!controlledSelected) {
        setInternalSelected((prev) => {
          const next = computeNext(prev);
          onSelectedIdsChange?.(next);
          return next;
        });
      } else {
        onSelectedIdsChange?.(computeNext(controlledSelected));
      }
      onSelect?.(id);
    },
    [controlledSelected, multiSelect, onSelect, onSelectedIdsChange],
  );

  const focus = useCallback((id: string) => setFocusedId(id), []);

  // Move DOM focus whenever focusedId changes.
  useEffect(() => {
    if (focusedId) {
      const el = itemRefs.current.get(focusedId);
      if (el && document.activeElement !== el) {
        el.focus({ preventScroll: false });
      }
    }
  }, [focusedId]);

  // -- Keyboard handler --
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, nodeId: string) => {
      const flat = flatListRef.current;
      const idx = flat.findIndex((f) => f.node.id === nodeId);
      if (idx === -1) return;

      const entry = flat[idx];
      const isBranch = entry.node.children && entry.node.children.length > 0;

      let handled = true;
      switch (e.key) {
        case 'ArrowDown': {
          const next = flat[idx + 1];
          if (next) setFocusedId(next.node.id);
          break;
        }
        case 'ArrowUp': {
          const prev = flat[idx - 1];
          if (prev) setFocusedId(prev.node.id);
          break;
        }
        case 'ArrowRight': {
          if (isBranch && !expanded.has(nodeId)) {
            expand(nodeId);
          } else if (isBranch && expanded.has(nodeId)) {
            // Focus first child
            const child = flat[idx + 1];
            if (child && child.level > entry.level) setFocusedId(child.node.id);
          }
          break;
        }
        case 'ArrowLeft': {
          if (isBranch && expanded.has(nodeId)) {
            collapse(nodeId);
          } else {
            // Focus parent
            const parentId = parentMap.get(nodeId);
            if (parentId) setFocusedId(parentId);
          }
          break;
        }
        case 'Home': {
          if (flat.length > 0) setFocusedId(flat[0].node.id);
          break;
        }
        case 'End': {
          if (flat.length > 0) setFocusedId(flat[flat.length - 1].node.id);
          break;
        }
        case 'Enter':
        case ' ': {
          select(nodeId);
          if (isBranch) toggle(nodeId);
          break;
        }
        default:
          handled = false;
      }

      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [expanded, expand, collapse, toggle, select, parentMap],
  );

  // -- Props getters --
  const getRootProps = useCallback(
    (props?: { 'aria-label'?: string }): TreeRootProps => ({
      role: 'tree' as const,
      'aria-label': props?.['aria-label'],
      'aria-multiselectable': multiSelect || undefined,
    }),
    [multiSelect],
  );

  const visibleNodes: FlatTreeNode<T>[] = useMemo(
    () =>
      flatList.map((entry) => {
        const { node, level, posInSet, setSize } = entry;
        const isBranch = !!(node.children && node.children.length > 0);
        const isExpanded = expanded.has(node.id);
        const isSelected = selected.has(node.id);
        const isFocused = focusedId === node.id;

        const getItemProps = (): TreeItemProps => ({
          id: `treeitem-${node.id}`,
          ref: (el: HTMLElement | null) => {
            if (el) itemRefs.current.set(node.id, el);
            else itemRefs.current.delete(node.id);
          },
          role: 'treeitem' as const,
          tabIndex: isFocused ? 0 : -1,
          'aria-expanded': isBranch ? isExpanded : undefined,
          'aria-selected': isSelected,
          'aria-level': level + 1,
          'aria-setsize': setSize,
          'aria-posinset': posInSet,
          onClick: () => {
            setFocusedId(node.id);
            select(node.id);
            if (isBranch) toggle(node.id);
          },
          onKeyDown: (e: React.KeyboardEvent) => handleKeyDown(e, node.id),
        });

        return {
          node,
          level,
          isExpanded,
          isBranch,
          isSelected,
          isFocused,
          posInSet,
          setSize,
          getItemProps,
        };
      }),
    [flatList, expanded, selected, focusedId, select, toggle, handleKeyDown],
  );

  return {
    getRootProps,
    visibleNodes,
    state: { expandedIds: expanded, focusedId, selectedIds: selected },
    expand,
    collapse,
    toggle,
    expandAll,
    collapseAll,
    select,
    focus,
  };
}
