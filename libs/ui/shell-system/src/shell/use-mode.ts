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

const NOOP_RESULT: UseModeResult = {
  activeMode: undefined,
  // Outside a <Shell> tree mode-switching is undefined; the no-op keeps the
  // hook's shape stable so consumers can call it unconditionally in dev.
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  setActiveMode: () => {},
  actions: {},
  mode: undefined,
};

let warnedNoShell = false;

/**
 * useMode — read + control the Shell's active mode.
 *
 * Must be called inside a `<Shell>` subtree. If no Shell ancestor is found,
 * this hook returns a stable no-op shape (`activeMode: undefined`, empty
 * actions) and emits a single dev-mode `console.warn` so the mismatch is
 * visible during development without crashing production.
 */
export function useMode(): UseModeResult {
  const ctx = React.useContext(ShellModeContext);
  if (ctx) return ctx;
  if (process.env.NODE_ENV !== 'production' && !warnedNoShell) {
    warnedNoShell = true;
    console.warn(
      '[shell-system] useMode() was called outside a <Shell> tree. ' +
        'Returning a no-op { activeMode: undefined, actions: {} } shape.',
    );
  }
  return NOOP_RESULT;
}
