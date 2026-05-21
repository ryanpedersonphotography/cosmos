import type * as React from 'react';
import { Toaster, useToast } from 'shell-system';

/**
 * `/toast` — Playwright smoke route for `useToast` + `<Toaster>`.
 *
 * Mounts the outlet, exposes buttons that push info/error/sticky toasts,
 * and a button that triggers an overflow scenario (push N+1 where N is
 * the default stack-max). The spec asserts:
 *
 *   - the outlet container's `aria-live` is `polite` (A18 chosen value);
 *   - per-toast `aria-live` upgrades to `assertive` when `level === 'error'`;
 *   - `getComputedStyle().transitionDuration` resolves the
 *     `var(--shell-dur-fast)` token to its concrete browser value
 *     (jsdom can't do this, hence the Playwright proof);
 *   - auto-dismiss removes a toast after its `durationMs`;
 *   - overflow drops the oldest toast (FIFO).
 */
export function ToastRoute(): React.ReactElement {
  return (
    <main
      style={{
        padding: 24,
        fontFamily: 'system-ui, sans-serif',
        minHeight: '100vh',
      }}
      // Apply theme+mode+style so the toast-* + motion tokens resolve
      // to concrete values for the Playwright computed-style assertion.
      className="shell-theme-default shell-mode-dark shell-style-voyager"
    >
      <h1>useToast smoke</h1>
      <ToastDriver />
      <Toaster />
    </main>
  );
}

function ToastDriver(): React.ReactElement {
  const { push, clear, toasts } = useToast();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320 }}>
      <button
        type="button"
        data-testid="push-info"
        onClick={() => push({ id: `info-${Date.now()}`, title: 'Info toast', durationMs: 4000 })}
      >
        Push info (4000ms)
      </button>
      <button
        type="button"
        data-testid="push-error"
        onClick={() =>
          push({
            id: `error-${Date.now()}`,
            title: 'Error toast',
            level: 'error',
            durationMs: 4000,
          })
        }
      >
        Push error (assertive)
      </button>
      <button
        type="button"
        data-testid="push-sticky"
        onClick={() =>
          push({
            id: 'sticky',
            title: 'Sticky',
            durationMs: Number.POSITIVE_INFINITY,
          })
        }
      >
        Push sticky (Infinity)
      </button>
      <button
        type="button"
        data-testid="push-overflow"
        onClick={() => {
          // Push N+1 deterministically by id so the test can assert which
          // ids survive after the oldest is dropped.
          push({ id: 'q-a', title: 'A', durationMs: Number.POSITIVE_INFINITY });
          push({ id: 'q-b', title: 'B', durationMs: Number.POSITIVE_INFINITY });
          push({ id: 'q-c', title: 'C', durationMs: Number.POSITIVE_INFINITY });
          push({ id: 'q-d', title: 'D', durationMs: Number.POSITIVE_INFINITY });
        }}
      >
        Push overflow (N+1)
      </button>
      <button
        type="button"
        data-testid="clear"
        onClick={() => {
          clear();
        }}
      >
        Clear
      </button>
      <p data-testid="queue-count">{toasts.length}</p>
    </div>
  );
}
