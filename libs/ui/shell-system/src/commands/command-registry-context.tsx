import * as React from 'react';

import type { CommandRegistry, RegisterCommandOptions } from './types';

// Internal alias of the type-erased descriptor row that lives in
// `CommandRegistry`. The `<any>` it carries is declared once on
// `CommandRegistry` (see ./types.ts) per ADR-0002 — this file only
// references the erased shape via the lookup, no extra disable needed.
type ErasedDescriptor = CommandRegistry[string];

/**
 * Internal mutable backbone shared by every `useCommandRegistry` consumer
 * mounted under the same provider. Mirrors the
 * `PanelContextMenuRuntimeProvider` registry pattern
 * (`src/panel/panel-context-menu.tsx:111-153`): mutable Map keyed by id,
 * an external-store subscription model so React 19 `useSyncExternalStore`
 * can give consumers stable snapshots without re-renders churning the
 * registry shape.
 *
 * Storage shape on the wire is `Record<id, CommandDescriptor<any>>` —
 * matches `ToolRegistry.tools` per ADR-0002. The Map is the dedupe /
 * stability primitive inside the registry; the snapshot is the
 * type-erased record we hand to consumers.
 */
export interface CommandRegistryStore {
  /** Read the current snapshot. Stable identity unless a registration changed. */
  getSnapshot: () => CommandRegistry;
  /** Subscribe to snapshot changes. Returns an unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Register a descriptor. Later registration of the same id wins, with a
   * dev-mode warn. Returns a cleanup function that unregisters this
   * specific registration (it will NOT unregister a later overwrite — the
   * id-owner at cleanup time is what comes off the table).
   */
  register: (descriptor: ErasedDescriptor, options?: RegisterCommandOptions) => () => void;
  /** Imperative unregister by id. No-op if nothing is registered there. */
  unregister: (id: string) => void;
}

const CommandRegistryContext = React.createContext<CommandRegistryStore | null>(null);

/**
 * Build a fresh `CommandRegistryStore`. Exported for tests / advanced
 * consumers that want to construct a store outside the React tree; most
 * callers should use `<CommandRegistryProvider>` and read it via the
 * hook.
 */
export function createCommandRegistryStore(initial?: CommandRegistry): CommandRegistryStore {
  const entries = new Map<string, ErasedDescriptor>();
  if (initial) {
    for (const id of Object.keys(initial)) {
      const descriptor = initial[id];
      if (descriptor !== undefined) entries.set(id, descriptor);
    }
  }

  const listeners = new Set<() => void>();
  let snapshot: CommandRegistry = buildSnapshot(entries);

  const notify = () => {
    snapshot = buildSnapshot(entries);
    for (const l of listeners) l();
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    register(descriptor) {
      const { id } = descriptor;
      const existing = entries.get(id);
      // Same-reference re-registration is idempotent: no warn (it's not a
      // duplicate, it's the same registration), no notify (snapshot is
      // unchanged), and the returned cleanup still detaches THIS
      // descriptor. Lets effect-driven contributors (`<CommandContributor>`,
      // StrictMode double-mount, value-driven loops that re-register from
      // a stable table) churn without re-render churn or noisy warns.
      if (existing === descriptor) {
        return () => {
          if (entries.get(id) === descriptor) {
            entries.delete(id);
            notify();
          }
        };
      }
      if (process.env.NODE_ENV !== 'production' && existing) {
        console.warn(
          `[shell-system] useCommandRegistry: duplicate command id '${id}' — later wins.`,
        );
      }
      entries.set(id, descriptor);
      notify();
      return () => {
        // Only clear the table slot if THIS descriptor still owns it.
        // A later registration of the same id has won — we must not
        // pull its descriptor out from under it on our own cleanup.
        if (entries.get(id) === descriptor) {
          entries.delete(id);
          notify();
        }
      };
    },
    unregister(id) {
      if (entries.delete(id)) {
        notify();
      }
    },
  };
}

function buildSnapshot(entries: Map<string, ErasedDescriptor>): CommandRegistry {
  const out: CommandRegistry = Object.create(null) as CommandRegistry;
  for (const [id, descriptor] of entries) {
    out[id] = descriptor;
  }
  return out;
}

export interface CommandRegistryProviderProps {
  /**
   * Optional initial registry to seed the store with. Typically the
   * output of `createCommandRegistry({ commands: [...] })` carrying
   * built-in command descriptors. Subsequent runtime registrations layer
   * on top (and may overwrite per the warn-later-wins policy).
   *
   * Identity matters — the initial set is captured ONCE on first mount.
   * Changing this prop across renders does NOT re-seed the store; that's
   * intentional, mirroring how `useState` only honors its initializer on
   * mount.
   */
  initialRegistry?: CommandRegistry;
  children?: React.ReactNode;
}

/**
 * Provider that hands a `CommandRegistryStore` to every descendant hook /
 * contributor. Hosting the provider at the app root makes the registry
 * span the whole tree; nesting providers scopes a sub-tree to its own
 * isolated registry (useful for tests, sandboxed surfaces, future
 * modal-only command sets).
 */
export function CommandRegistryProvider({
  initialRegistry,
  children,
}: CommandRegistryProviderProps): React.ReactElement {
  // Lazy init — `createCommandRegistryStore` allocates the Map + Set
  // ONCE per provider mount, never on re-render.
  const [store] = React.useState(() => createCommandRegistryStore(initialRegistry));
  return (
    <CommandRegistryContext.Provider value={store}>{children}</CommandRegistryContext.Provider>
  );
}

/**
 * Read the store from context. Returns `null` outside a provider — the
 * hook layer handles the no-provider case by falling back to a
 * tree-local store so contributors render fine in tests / standalone
 * setups.
 */
export function useCommandRegistryContext(): CommandRegistryStore | null {
  return React.useContext(CommandRegistryContext);
}
