import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';

export type PomodoroAction = { type: 'start' } | { type: 'pause' } | { type: 'reset' };

interface PomodoroBusValue {
  send: (action: PomodoroAction) => void;
  setDispatcher: (dispatcher: ((action: PomodoroAction) => void) | null) => void;
}

const PomodoroBusContext = createContext<PomodoroBusValue | null>(null);

export function PomodoroBusProvider({ children }: { children: ReactNode }) {
  const dispatchRef = useRef<((action: PomodoroAction) => void) | null>(null);
  const value = useMemo<PomodoroBusValue>(
    () => ({
      send: (action) => {
        dispatchRef.current?.(action);
      },
      setDispatcher: (dispatcher) => {
        dispatchRef.current = dispatcher;
      },
    }),
    [],
  );
  return <PomodoroBusContext.Provider value={value}>{children}</PomodoroBusContext.Provider>;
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
