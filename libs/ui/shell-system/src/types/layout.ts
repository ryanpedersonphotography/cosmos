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
 * Keys inside `splitters`, `splitSurfaces`, and `docks` are the `id`
 * props passed to those primitives. Without an `id`, a primitive cannot
 * participate in persistence.
 */
export interface SerializedShellLayout {
  shell?: {
    sizes?: Partial<ShellSizes>;
    collapsed?: Partial<ShellCollapsed>;
  };
  /** Splitter `id` → committed position. */
  splitters?: Record<string, number>;
  /** SplitSurface `id` → pane-index-keyed fractions (length matches pane count). */
  splitSurfaces?: Record<string, number[]>;
  /** DockSurface `id` → dockview-core layout JSON. */
  docks?: Record<string, SerializedDockLayout>;
  /** Last active mode at time of serialization. */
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
