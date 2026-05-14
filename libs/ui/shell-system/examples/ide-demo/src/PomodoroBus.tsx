import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';

export type PomodoroAction =
  | { type: 'start' }
  | { type: 'pause' }
  | { type: 'reset' };

interface PomodoroBusValue {
  /**
   * Mutable slot the active Pomodoro tool registers its dispatcher into.
   * Mode `actions` dereference this via `bus.dispatch?.current?.(...)`
   * rather than reading a module-global, so multiple Pomodoro instances
   * cannot clobber each other and StrictMode mount cycles do not race.
   */
  dispatch: { current: ((action: PomodoroAction) => void) | null };
}

const PomodoroBusContext = createContext<PomodoroBusValue | null>(null);

export function PomodoroBusProvider({ children }: { children: ReactNode }) {
  const dispatchRef = useRef<((action: PomodoroAction) => void) | null>(null);
  const value = useMemo<PomodoroBusValue>(() => ({ dispatch: dispatchRef }), []);
  return (
    <PomodoroBusContext.Provider value={value}>
      {children}
    </PomodoroBusContext.Provider>
  );
}

/**
 * Read the bus from outside the React tree (for mode `actions` definitions
 * captured at module init). Use this getter inside an `onClick` callback,
 * not at render time — the bus only exists once a provider has rendered.
 */
export function usePomodoroBus(): PomodoroBusValue {
  const ctx = useContext(PomodoroBusContext);
  if (!ctx) {
    throw new Error('usePomodoroBus must be used inside <PomodoroBusProvider>');
  }
  return ctx;
}
