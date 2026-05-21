import * as React from 'react';

import {
  createCommandRegistryStore,
  useCommandRegistryContext,
  type CommandRegistryStore,
} from './command-registry-context';
import type {
  CommandDescriptor,
  CommandRegistry,
  RegisterCommandOptions,
  UseCommandRegistryResult,
} from './types';

/**
 * Headless command registry hook.
 *
 * Returns a stable bundle for reading, mutating, and dispatching against
 * the nearest `CommandRegistryProvider`'s store (or a tree-local
 * fallback store when no provider is mounted — useful in tests and
 * isolated subtrees).
 *
 * # Why both `register` AND `unregister`?
 *
 * The spec was ambiguous (see roadmap-ide-behaviors.md § Phase 1.1 design
 * constraints, A18) between three shapes:
 *   1. Cleanup-returning `register(descriptor): () => void` ONLY
 *      (forces effect-driven contribution; pure for `useEffect`).
 *   2. Imperative pair `register` + `unregister(id)` ONLY
 *      (idiomatic for value-driven / loop-driven catalogs).
 *   3. BOTH.
 *
 * This hook ships shape **3** — `register` returns a cleanup function
 * AND a companion `unregister(id)` is exposed.
 *
 * Trade-off: the surface is slightly larger (two ways to undo a
 * registration); the win is that both consumer styles — effect-driven
 * (e.g. `<CommandContributor>`, declarative React components) AND
 * value-driven (a non-React loop that registers from a config table) —
 * get an ergonomic primitive without one having to fight the other's
 * shape. The cleanup function is closure-bound to the specific
 * descriptor registered, so it correctly no-ops if a later registration
 * has already overwritten the id; `unregister(id)` is unconditional and
 * removes whatever is currently parked under that id. Pick whichever
 * matches your call site.
 *
 * # Provider semantics
 *
 * When mounted under a `<CommandRegistryProvider>`, the hook reads /
 * writes the shared store, so every consumer in the tree sees the same
 * snapshot. When mounted WITHOUT a provider, the hook lazily allocates a
 * tree-local store — registrations are still observable from the same
 * hook instance but won't escape into a parent tree. The expected
 * production layout is one provider near the app root; the
 * no-provider fallback exists so headless tests and isolated demos
 * Just Work.
 *
 * # Identity stability
 *
 * `register`, `unregister`, and `run` references are stable across
 * re-renders. The `commands` snapshot reference changes ONLY when an
 * actual registration changed (it comes off `useSyncExternalStore`,
 * which only fires a render when the store notifies).
 *
 * # Per-call argument narrowing (ADR-0002)
 *
 * The registry boundary is type-erased — `commands` is `Record<string,
 * CommandDescriptor<any>>`. Narrow at the call site:
 *
 *   run<{ uri: string }>('editor.format', { uri: 'file:///foo' });
 *
 * Or look up a descriptor and cast its `run`:
 *
 *   const d = commands['editor.format'] as CommandDescriptor<{ uri: string }> | undefined;
 *   void d?.run({ uri: '...' });
 *
 * @public
 */
export function useCommandRegistry(): UseCommandRegistryResult {
  const contextStore = useCommandRegistryContext();

  // Tree-local fallback when there's no provider. Allocated once per
  // hook instance and held in a ref so it survives re-renders. Mirrors
  // the fallback pattern in `<Panel.ContextMenu>`
  // (`src/panel/panel-context-menu.tsx:327-336`).
  const fallbackRef = React.useRef<CommandRegistryStore | null>(null);
  if (!contextStore && !fallbackRef.current) {
    fallbackRef.current = createCommandRegistryStore();
  }
  const store = contextStore ?? fallbackRef.current;
  if (!store) {
    // Unreachable — the conditional above guarantees we have one.
    throw new Error('useCommandRegistry: registry store is unexpectedly null');
  }

  const commands = React.useSyncExternalStore(
    React.useCallback((listener) => store.subscribe(listener), [store]),
    React.useCallback(() => store.getSnapshot(), [store]),
    React.useCallback(() => store.getSnapshot(), [store]),
  );

  const register = React.useCallback(
    (descriptor: CommandRegistry[string], options?: RegisterCommandOptions) =>
      store.register(descriptor, options),
    [store],
  );

  const unregister = React.useCallback(
    (id: string) => {
      store.unregister(id);
    },
    [store],
  );

  const run = React.useCallback(
    <TArgs = unknown>(id: string, args?: TArgs): ReturnType<CommandDescriptor<TArgs>['run']> => {
      const snapshot = store.getSnapshot();
      const descriptor = snapshot[id] as CommandDescriptor<TArgs> | undefined;
      if (!descriptor) {
        throw new Error(`useCommandRegistry: no command registered with id '${id}'`);
      }
      return descriptor.run(args as TArgs);
    },
    [store],
  );

  return {
    commands,
    register,
    unregister,
    run,
  };
}

// Re-export the type so consumers can `import type { CommandRegistry } from
// './use-command-registry'` if they prefer co-locating the type-import with
// the hook. The canonical home stays `./types`.
export type { CommandRegistry };
