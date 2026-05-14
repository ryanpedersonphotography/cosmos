import { useEffect, useReducer, useRef } from 'react';
import { usePomodoroBus } from '../PomodoroBus';
import './Pomodoro.css';

type PomodoroPhase = 'focus' | 'break' | 'idle';

interface PomodoroState {
  phase: PomodoroPhase;
  remainingMs: number;
  running: boolean;
}

const FOCUS_MS = 25 * 60 * 1000;
const BREAK_MS = 5 * 60 * 1000;

type Action =
  | { type: 'start' }
  | { type: 'pause' }
  | { type: 'reset' }
  | { type: 'tick'; deltaMs: number }
  | { type: 'switchPhase' };

function reducer(state: PomodoroState, action: Action): PomodoroState {
  switch (action.type) {
    case 'start':
      if (state.phase === 'idle') {
        return { phase: 'focus', remainingMs: FOCUS_MS, running: true };
      }
      return { ...state, running: true };
    case 'pause':
      return { ...state, running: false };
    case 'reset':
      return { phase: 'idle', remainingMs: 0, running: false };
    case 'tick': {
      if (!state.running) return state;
      const next = state.remainingMs - action.deltaMs;
      if (next <= 0) {
        const nextPhase: PomodoroPhase = state.phase === 'focus' ? 'break' : 'focus';
        const ms = nextPhase === 'focus' ? FOCUS_MS : BREAK_MS;
        return { phase: nextPhase, remainingMs: ms, running: true };
      }
      return { ...state, remainingMs: next };
    }
    case 'switchPhase':
      return state;
  }
}

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Pomodoro — a demonstration tool that owns its own timer state, exposes
 * `start` / `pause` / `reset` actions back to the host via a global event
 * bus, and reads no shell-system imports (matching the tool zero-import
 * invariant).
 *
 * The host's `pomodoro` mode wires its `actions` map to dispatch on this
 * bus, so a toolbar button can call `useMode().actions.start?.()` even
 * though this component is mounted inside a DockSurface tab.
 */
export function Pomodoro() {
  const [state, dispatch] = useReducer(reducer, {
    phase: 'idle',
    remainingMs: 0,
    running: false,
  });
  const lastTickRef = useRef<number>(performance.now());
  const bus = usePomodoroBus();

  // Register this instance's dispatcher into the shared bus ref. The bus
  // is provided by <PomodoroBusProvider> in App.tsx; mode actions read
  // through it. StrictMode-safe (set on mount, clear on unmount in
  // declaration order). Multiple instances clobber each other by design
  // here — this is demo-scope; a production library would use an
  // instance-keyed registry.
  useEffect(() => {
    bus.dispatch.current = dispatch;
    return () => {
      if (bus.dispatch.current === dispatch) {
        bus.dispatch.current = null;
      }
    };
  }, [bus]);

  useEffect(() => {
    if (!state.running) return;
    // 500ms tick — enough granularity for 1-second display, cheap on the
    // event loop, no rAF drain.
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      dispatch({ type: 'tick', deltaMs: delta });
    }, 500);
    lastTickRef.current = performance.now();
    return () => {
      window.clearInterval(id);
    };
  }, [state.running]);

  const label = state.phase === 'idle' ? 'Idle' : state.phase === 'focus' ? 'Focus' : 'Break';

  return (
    <div className="pomodoro" data-phase={state.phase}>
      <div className="pomodoro-phase">{label}</div>
      <div className="pomodoro-timer">
        {state.phase === 'idle' ? '--:--' : format(state.remainingMs)}
      </div>
      <div className="pomodoro-controls">
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'start' });
          }}
          disabled={state.running}
        >
          Start
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'pause' });
          }}
          disabled={!state.running}
        >
          Pause
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'reset' });
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
