import type * as React from 'react';
import type { DockTool, DockPanelSpec } from '../dock-surface';

/**
 * A named preset of params for a specific tool. Configurations may be
 * declared by the catalog author (built-in / "opinionated") or saved at
 * runtime by the consumer (user-created), and both flow through the same
 * shape so menus and picker UIs can treat them uniformly.
 */
export interface ToolConfiguration<TParams = unknown> {
  /** Stable id, unique within a tool's `configurations` array. */
  id: string;
  /** Display label for menus / pickers. */
  label: string;
  /** Optional longer description for tooltips / details. */
  description?: string;
  /** Optional icon override; falls back to the tool's icon. */
  icon?: React.ReactNode;
  /** Params handed to the tool component when this configuration is chosen. */
  params: TParams;
  /** Origin of the configuration — `'builtin'` (catalog author) or `'saved'` (consumer-created). */
  source?: 'builtin' | 'saved';
}

/**
 * Context passed to a tool's right-click menu — resolvers receive it, and
 * action `run` callbacks receive it. Deliberately product-agnostic: it
 * carries `panelId` / `toolId` and the tool's own `params`, nothing else.
 * Domain concerns (entity id, entity kind, cross-panel selection) live in
 * consumer code, derived from `params` or read from consumer state. Keeps
 * the registry boundary type-erased per ADR-0002.
 */
export interface ContextMenuCtx<TParams = unknown> {
  /** Id of the panel the menu was raised from. */
  panelId: string;
  /** Id of the tool currently rendering in that panel. */
  toolId: string;
  /** The tool's `params` (same value handed to the tool component). */
  params?: TParams;
}

/**
 * Discriminated union of menu entry shapes. Locked to `action | separator |
 * submenu` — variants like checkbox / radio / heading are out-of-scope until
 * a concrete need surfaces, so the union stays narrow and the runtime that
 * consumes it (Phase 2a `<Panel.ContextMenu>`) doesn't grow renderer branches
 * speculatively.
 */
export type ContextMenuItem<TParams = unknown> =
  | {
      kind: 'action';
      /** Stable id, unique within its sibling list. Used to track pending state. */
      id: string;
      /** Display label. */
      label: string;
      /** Optional icon. */
      icon?: React.ReactNode;
      /**
       * Invoked when the action is chosen. Async-first: returning a Promise
       * lets the runtime (Phase 2a) track pending state via `aria-busy`.
       */
      run: (ctx: ContextMenuCtx<TParams>) => void | Promise<void>;
      /** Render the item as non-invocable when true. */
      disabled?: boolean;
    }
  | { kind: 'separator' }
  | {
      kind: 'submenu';
      /** Display label for the parent entry. */
      label: string;
      /** Nested items; recursive use of the same `TParams`. */
      items: ContextMenuItem<TParams>[];
    };

/**
 * Tool entry in a catalog — describes a tool type plus the menu metadata
 * and configurations a host UI needs to offer it.
 */
export interface ToolDescriptor<TParams = unknown> {
  /** Stable id, unique across the catalog. Used as the `toolId` everywhere downstream. */
  id: string;
  /** Display label. */
  label: string;
  /** Optional longer description. */
  description?: string;
  /** Optional icon. */
  icon?: React.ReactNode;
  /** The React component this tool renders. Receives `params` per `DockTool`. */
  Component: DockTool<TParams>;
  /**
   * Optional grouping key for menus (e.g. `'editors'`, `'inspectors'`,
   * `'workspace-modes'`). Consumers decide how to use it; the menu falls
   * back to flat listing when omitted.
   */
  group?: string;
  /** Named configurations / presets. Built-in entries live here at catalog-init time. */
  configurations?: ToolConfiguration<TParams>[];
  /**
   * Tool-aware right-click menu. Type-only seam in Phase 1; the runtime
   * `<Panel.ContextMenu>` slot that consumes this lands in Phase 2a.
   *
   * Three callable shapes (one resolver type covers all of them):
   *  - `ContextMenuItem<TParams>[]` — static items known at descriptor time
   *  - `(ctx) => ContextMenuItem<TParams>[]` — sync resolver, runs on open
   *  - `(ctx) => Promise<ContextMenuItem<TParams>[]>` — async resolver
   *
   * Items are locked to `action | separator | submenu`. Variants like
   * checkbox / radio / heading are intentionally out-of-scope.
   */
  contextMenu?:
    | ContextMenuItem<TParams>[]
    | ((
        ctx: ContextMenuCtx<TParams>,
      ) => ContextMenuItem<TParams>[] | Promise<ContextMenuItem<TParams>[]>);
}

/** Top-level catalog shape — consumer-authored. */
export interface ToolCatalog {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- catalog holds descriptors with heterogeneous params shapes; type-erasure is the design (see ToolDescriptor JSDoc)
  tools: ToolDescriptor<any>[];
}

/**
 * Storage backend interface for savable configurations. The default
 * implementation uses `localStorage`; consumers swap to IndexedDB, server
 * sync, or any other backend by passing a custom adapter to
 * `useSavedToolConfigurations`.
 */
export interface SavedConfigurationsStorage {
  read(toolId: string): ToolConfiguration[];
  write(toolId: string, configurations: ToolConfiguration[]): void;
  /**
   * Wipe every saved configuration this adapter owns — including tools that
   * were never read or written through `useSavedToolConfigurations` in the
   * current session. The bundled `localStorage` adapter enumerates and
   * removes every key with its configured prefix; custom adapters do the
   * equivalent for their backend (server DELETE, IndexedDB clear, etc.).
   */
  clear(): void;
}

/**
 * Result of `createToolRegistry`. Bundles the flat tools record DockSurface
 * needs with lookup, resolution, and panel-spec helpers everything else
 * needs.
 */
export interface ToolRegistry {
  /** Flat record for `<DockSurface tools={…}>`. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry holds tools with heterogeneous params shapes; matches the DockSurface contract
  tools: Record<string, DockTool<any>>;
  /** Get the full ToolDescriptor by id, or undefined if unknown. */
  getDescriptor: (toolId: string) => ToolDescriptor | undefined;
  /** Get a single configuration by (toolId, configId), or undefined. */
  getConfiguration: (toolId: string, configId: string) => ToolConfiguration | undefined;
  /** Resolve a (toolId, configId) tuple to the raw params, or undefined. */
  resolveParams: (toolId: string, configId: string) => unknown;
  /**
   * Build a `DockPanelSpec` from a tool + optional configuration pick. The
   * `configId` is resolved at construction time: the resulting spec carries
   * the raw `params`, not the configId. This is the "bake-at-make-time"
   * persistence model — saved layouts are stable against catalog
   * refactoring.
   *
   * The alternative model (store `configId` on the spec, resolve at render
   * time) is intentionally NOT implemented today but the seam is documented
   * in the README — extend `DockPanelSpec` with a `configRef` field and
   * resolve via `registry` in your DockSurface's component-adapter layer.
   */
  makePanelSpec: (input: {
    id: string;
    toolId: string;
    /** Optional preset id; resolves to `configuration.params` at build time. */
    configId?: string;
    /** Overrides the resolved configuration's title / params if set. */
    title?: string;
    params?: unknown;
    position?: DockPanelSpec['position'];
  }) => DockPanelSpec;
  /** All tools in catalog order (built-ins). Stable reference per registry. */
  listTools: () => ToolDescriptor[];
  /** All configurations for a tool (built-in only — savable configs are surfaced separately via the hook). */
  listConfigurations: (toolId: string) => ToolConfiguration[];
}
