import type * as React from 'react';

/**
 * A command descriptor — a stable, addressable invocation point in the shell.
 *
 * Sibling to `ToolDescriptor` (see `src/tool-catalog/types.ts`) but for
 * imperative actions rather than panel-rendering tools. Commands are the
 * unit of dispatch for keybindings (Phase 1.2), command palettes (future
 * UI tool), and context-menu actions.
 *
 * Generic over `TArgs` so a caller can narrow per-command at the CALL SITE
 * (e.g. `useCommandRegistry<MyArgs>('my.command').run(args)`). The registry
 * itself stores `CommandDescriptor<any>` per ADR-0002 type-erasure (see
 * `src/tool-catalog/types.ts:117-121` for the precedent).
 */
export interface CommandDescriptor<TArgs = unknown> {
  /** Stable id, unique across the registry. Used everywhere downstream as the dispatch key. */
  id: string;
  /** Display label for command palettes / menus / keybinding hints. */
  title: string;
  /** Optional icon for chrome that wants one. */
  icon?: React.ReactNode;
  /**
   * Optional keyboard shortcut hint shown in palettes / menus (e.g.
   * `'Cmd+Shift+P'`). DESCRIPTIVE only — the registry does NOT install a
   * listener for this string; binding a key to a command is Phase 1.2's
   * `useKeybinding` responsibility.
   */
  shortcut?: string;
  /**
   * Optional pure guard called by call-site UI (palette, keybinding,
   * context menu) BEFORE invoking `run`. Returning `false` should hide /
   * disable / skip the command in the consumer chrome. The hook does NOT
   * call `when` from `run` — `run` always dispatches; gating is the
   * caller's contract.
   */
  when?: () => boolean;
  /**
   * Imperative handler. May be sync (`void`) or async (`Promise<void>`);
   * `run(id, args)` on the hook returns whatever the descriptor returns,
   * so consumers can `await` it when they need pending-state tracking.
   */
  run: (args: TArgs) => void | Promise<void>;
}

/**
 * Type-erased lookup table. Mirrors the `ToolRegistry.tools` shape (see
 * `src/tool-catalog/types.ts:147-150`) — `Record<id, descriptor<any>>` at
 * the boundary, per-id narrowing at the call site.
 *
 * @see ADR-0002 (`docs/ADR/0002-type-erased-tool-registry.md`)
 */
export type CommandRegistry =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry holds commands with heterogeneous args shapes; matches the ADR-0002 contract used by ToolRegistry.tools (src/tool-catalog/types.ts:149-150)
  Record<string, CommandDescriptor<any>>;

/**
 * Consumer-authored catalog input. Parallels `ToolCatalog`; held as the
 * starting set when constructing a registry with `createCommandRegistry`.
 *
 * The element type widens to `CommandRegistry[string]` — the single
 * declaration of the type-erased descriptor lives on `CommandRegistry`
 * (per ADR-0002), so this surface inherits the erasure without an extra
 * `<any>`.
 */
export interface CommandCatalog {
  commands: CommandRegistry[string][];
}

/**
 * Options accepted by `useCommandRegistry().register(descriptor, options?)`.
 * Reserved for future expansion (priority, scope); empty by design today
 * so the call sites stay forward-compatible.
 */
export interface RegisterCommandOptions {
  /**
   * Reserved. Currently unused. Future scope discriminator for per-mode
   * command sets (e.g. `'global' | 'editor'`).
   */
  scope?: string;
}

/**
 * Return shape of `useCommandRegistry()`.
 *
 * @see useCommandRegistry for JSDoc on the register / unregister pair
 *   (A18 spec-ambiguity resolution: BOTH cleanup-returning `register` AND
 *   imperative `unregister(id)` are exposed).
 */
export interface UseCommandRegistryResult {
  /**
   * Snapshot of currently-registered commands keyed by `id`. Identity is
   * stable across re-renders that do NOT change registrations.
   */
  commands: CommandRegistry;
  /**
   * Register a command. Returns a cleanup function that unregisters it —
   * suitable for direct return from `useEffect`. The same id may be
   * registered multiple times across the tree; later registrations win
   * (with a dev-mode warn, mirroring `createToolRegistry`). The
   * descriptor type widens to the catalog member type (one disable lives
   * on `CommandRegistry` / `CommandCatalog`); per-call narrowing happens
   * at the consumer site.
   */
  register: (descriptor: CommandRegistry[string], options?: RegisterCommandOptions) => () => void;
  /**
   * Imperative unregister by id. Companion to `register`'s cleanup
   * function. Provided for value-driven call sites (loops, dynamic
   * catalogs) that cannot capture the closure cleanup returned from
   * `register`. No-op if the id is not currently registered. Reference is
   * stable across re-renders.
   */
  unregister: (id: string) => void;
  /**
   * Dispatch a command by id. Returns whatever `descriptor.run(args)`
   * returns — `void` for sync handlers, `Promise<void>` for async.
   * Throws when the id is not registered (deliberately loud — silent
   * dispatch would hide consumer bugs).
   *
   * Per-call narrowing: pass an explicit type argument to tie the
   * `args` parameter to the dispatched descriptor at the call site,
   * e.g. `run<MyArgs>('my.command', args)`. The registry boundary
   * stays erased; `TArgs` flows through both the input parameter and
   * the cast applied when looking the descriptor up.
   */
  run: <TArgs = unknown>(id: string, args?: TArgs) => ReturnType<CommandDescriptor<TArgs>['run']>;
}
