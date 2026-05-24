import type { TreeViewProps, UseTreeViewResult } from './types';
import { useTreeView } from './use-tree-view';

/**
 * Headless tree-view render-prop component.
 *
 * Delegates all state management to {@link useTreeView} and renders nothing
 * of its own — the consumer supplies the JSX via the `children` render
 * callback.
 *
 * ```tsx
 * <TreeView nodes={data} onSelect={handleSelect}>
 *   {({ getRootProps, visibleNodes }) => (
 *     <ul {...getRootProps({ 'aria-label': 'File explorer' })}>
 *       {visibleNodes.map((flat) => (
 *         <li
 *           key={flat.node.id}
 *           {...flat.getItemProps()}
 *           style={{ paddingLeft: flat.level * 16 }}
 *         >
 *           {flat.isBranch ? (flat.isExpanded ? '▾' : '▸') : ' '}{' '}
 *           {flat.node.label}
 *         </li>
 *       ))}
 *     </ul>
 *   )}
 * </TreeView>
 * ```
 *
 * @public
 */
export function TreeView<T = unknown>(props: TreeViewProps<T>) {
  const { children, 'aria-label': ariaLabel, ...hookOptions } = props;
  const result: UseTreeViewResult<T> = useTreeView(hookOptions);

  // Override getRootProps to inject the component-level aria-label.
  const originalGetRootProps = result.getRootProps;
  const getRootProps: UseTreeViewResult<T>['getRootProps'] = (extra) =>
    originalGetRootProps({ 'aria-label': ariaLabel, ...extra });

  return <>{children({ ...result, getRootProps })}</>;
}
