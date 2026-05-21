import * as React from 'react';

import { useCommandRegistry } from './use-command-registry';
import type { CommandDescriptor } from './types';

export interface CommandContributorProps<TArgs = unknown> {
  /**
   * The descriptor to register while this component is mounted. Identity
   * matters — if a new object is passed across renders, the prior
   * registration cleans up and a fresh one mounts. Memoize the descriptor
   * at the consumer site (e.g. with `useMemo` or a module-level const) if
   * you want a stable registration across re-renders.
   */
  command: CommandDescriptor<TArgs>;
}

function CommandContributorImpl<TArgs>({ command }: CommandContributorProps<TArgs>): null {
  const { register } = useCommandRegistry();
  // Effect-driven register-on-mount / unregister-on-unmount, mirroring
  // the `usePanelContextMenu` precedent at
  // `src/panel/panel-context-menu.tsx:166-169`: the registry's `register`
  // returns a disposer, and we return it directly as the effect cleanup.
  React.useEffect(() => register(command), [register, command]);
  return null;
}

/**
 * `<CommandContributor command={descriptor} />` — declarative companion
 * to `useCommandRegistry`. Mount registers the command; unmount removes
 * it. Renders nothing.
 *
 * Use this when you want command registration to follow the lifecycle of
 * a React subtree (e.g. an editor pane registers its `editor.save`
 * command only while the editor is mounted). For value-driven or
 * non-React contribution paths, call `useCommandRegistry().register(...)`
 * inside an effect or use `unregister(id)` imperatively.
 *
 * @example
 *   const formatDoc: CommandDescriptor<{ uri: string }> = {
 *     id: 'editor.formatDocument',
 *     title: 'Format Document',
 *     shortcut: 'Shift+Alt+F',
 *     run: async ({ uri }) => format(uri),
 *   };
 *
 *   function Editor() {
 *     return (
 *       <>
 *         <CommandContributor command={formatDoc} />
 *         ...
 *       </>
 *     );
 *   }
 *
 * Generic over `TArgs`; consumers usually let inference handle it.
 *
 * @public
 */
export const CommandContributor = CommandContributorImpl as <TArgs = unknown>(
  props: CommandContributorProps<TArgs>,
) => React.ReactElement | null;
