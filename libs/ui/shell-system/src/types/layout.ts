import type { DockviewApi } from 'dockview-react';
import type { ShellSizes, ShellCollapsed } from '../shell';

/**
 * Opaque JSON shape produced by `DockviewApi.toJSON()` and consumed by
 * `DockviewApi.fromJSON()`. Treat as a black box — its internals belong
 * to dockview-core.
 */
export type SerializedDockLayout = ReturnType<DockviewApi['toJSON']>;

/**
 * Serializable snapshot of a Shell's layout. All fields are optional so
 * consumers can persist whichever subset matters for their app.
 *
 * Only `shell` and `activeMode` are written/read by the library itself.
 * The `splitters`, `splitSurfaces`, and `docks` maps are advisory: the
 * library does NOT auto-populate them. They exist as a documented shape
 * for consumers tracking multiple primitive instances — wire your own
 * keys (the HTML `id` attribute is a natural choice) and store layouts
 * under those keys yourself.
 */
export interface SerializedShellLayout {
  /** Shell-level sizes + collapsed flags. Auto-populated when Shell is controlled. */
  shell?: {
    sizes?: Partial<ShellSizes>;
    collapsed?: Partial<ShellCollapsed>;
  };
  /** Advisory: consumer-keyed Splitter positions. Not auto-populated. */
  splitters?: Record<string, number>;
  /** Advisory: consumer-keyed SplitSurface layouts (panel-id → flexGrow). Not auto-populated. */
  splitSurfaces?: Record<string, Record<string, number>>;
  /** Advisory: consumer-keyed DockSurface JSON snapshots. Not auto-populated. */
  docks?: Record<string, SerializedDockLayout>;
  /** Last active mode at time of serialization. Auto-populated when Shell modes are wired. */
  activeMode?: string;
}

/**
 * A named layout preset that can be activated via Shell's `activeMode`.
 *
 * `actions` is a free-form registry of named callables consumers can wire
 * to toolbar buttons or keybindings via `useMode().actions`. The library
 * itself never invokes them — mode lifecycle (enter/exit) is the only
 * thing the library fires automatically.
 */
export interface ModeConfig {
  /** Layout applied to the Shell when this mode becomes active. */
  layout?: SerializedShellLayout;
  /** Named actions invokable from consumer UI within this mode. */
  actions?: Record<string, () => void>;
  /** Fired AFTER `activeMode` becomes this mode's id. */
  onEnter?: () => void;
  /** Fired BEFORE `activeMode` becomes a different mode's id. */
  onExit?: () => void;
}
