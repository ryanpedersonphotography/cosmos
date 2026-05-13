import * as React from 'react';
import type { ModeConfig } from '../types/layout';

export interface UseModeResult {
  /** The id of the currently active mode, or `undefined` if none is set. */
  activeMode: string | undefined;
  /** Switch to a different mode by id. Fires `prev.onExit` then `next.onEnter`. */
  setActiveMode: (modeId: string) => void;
  /**
   * Named actions registered by the currently active mode. Empty object when
   * no mode is active or the active mode does not define actions.
   *
   * Wire to toolbar buttons / keybindings:
   * `<Toolbar.Item onClick={actions.startPomodoro}>Start</Toolbar.Item>`
   */
  actions: Record<string, () => void>;
  /** Full config for the currently active mode (or `undefined` if none). */
  mode: ModeConfig | undefined;
}

export const ShellModeContext = React.createContext<UseModeResult | null>(null);

/**
 * useMode — read + control the Shell's active mode.
 *
 * Must be called inside a `<Shell>` subtree that has `modes` configured. If
 * no Shell ancestor has modes, this hook returns a no-op shape with
 * `activeMode: undefined` and an empty actions registry.
 */
export function useMode(): UseModeResult {
  const ctx = React.useContext(ShellModeContext);
  if (ctx) return ctx;
  // No mode-enabled Shell ancestor — return a safe no-op shape so consumer
  // code does not crash when used in mode-less contexts.
  return {
    activeMode: undefined,
    setActiveMode: () => {},
    actions: {},
    mode: undefined,
  };
}
