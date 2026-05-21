import * as React from 'react';

import {
  dismiss as dismissToast,
  getServerSnapshot,
  getSnapshot,
  setStackMax,
  subscribe,
} from './toast-context';
import type { ToastDescriptor, ToasterProps } from './types';

/**
 * Default auto-dismiss timeout in milliseconds. Mirrors the value of
 * `--shell-toast-duration` (5000 ms) so the JS-side and CSS-side
 * defaults agree. A per-toast `durationMs` overrides this; `Infinity`
 * disables auto-dismiss.
 */
const DEFAULT_DURATION_MS = 5000;

/**
 * Reads `prefers-reduced-motion: reduce` via `useSyncExternalStore`.
 * Lifted from `src/disclosure/reveal.tsx:69-96` (and confirmed by the
 * Phase 1.4 pre-flight probe `reduced-motion-precedent`); duplicated
 * here rather than re-exported because `src/disclosure/index.ts` does
 * not export it as a public hook today and Phase 1.4 should not
 * broaden the disclosure module's public API as a side effect.
 *
 * SSR / jsdom safe: returns `false` when `window.matchMedia` is
 * unavailable so the default (motion ON) applies; tests that need
 * motion-disabled behaviour install a matchMedia stub before render.
 */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const subscribeMql = React.useCallback((onChange: () => void) => {
    const noop = (): void => {
      // No subscription possible when window or matchMedia is unavailable.
    };
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return noop;
    }
    const mql = window.matchMedia(query);
    mql.addEventListener('change', onChange);
    return () => {
      mql.removeEventListener('change', onChange);
    };
  }, []);
  const getMqlSnapshot = React.useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  }, []);
  const getServerMqlSnapshot = React.useCallback(() => false, []);
  return React.useSyncExternalStore(subscribeMql, getMqlSnapshot, getServerMqlSnapshot);
}

/**
 * Pull the resolved `--shell-toast-stack-max` value from the outlet
 * container's computed style and reflect it into the singleton store.
 * Falls back silently when computed-style isn't available (jsdom in
 * unit tests) or when the value can't be parsed — the store keeps its
 * default of 3.
 */
function syncStackMaxFromComputedStyle(el: HTMLElement | null): void {
  if (!el) return;
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return;
  }
  const raw = window.getComputedStyle(el).getPropertyValue('--shell-toast-stack-max').trim();
  if (!raw) return;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return;
  setStackMax(parsed);
}

/**
 * `<Toaster>` — the single styled outlet that consumes the
 * `useToast` queue and renders the visible stack.
 *
 * # `aria-live` assertion-level (A18 resolution)
 *
 * Container declares `aria-live="polite"` (precedent:
 * `src/panel/panel-context-menu-default.tsx:355`). Per-toast nodes
 * inherit `polite` unless their `level === 'error'`, in which case
 * the node sets its own `aria-live="assertive"`. Inner overrides
 * outer per the ARIA Live Regions spec.
 *
 * Trade-off vs. always-`polite` / always-`assertive` / role-based:
 * see `ToastLevel` JSDoc for the full A18 rationale.
 *
 * # Motion + reduced-motion
 *
 * Reuses the existing `--shell-dur-fast` / `--shell-ease` foundation
 * tokens for transition timing. New tokens introduced here are
 * layout/sizing-only (`--shell-toast-width`, `--shell-toast-gap`,
 * `--shell-toast-slide-distance`, `--shell-toast-stack-max`,
 * `--shell-toast-duration`). When `prefers-reduced-motion: reduce`
 * is active, the inline transition keys are omitted entirely so
 * computed-style assertions observe an empty transition contract.
 *
 * # Portal
 *
 * Renders inline by default — no portal. Consumers who need to escape
 * a stacking-context trap wrap the outlet in their own portal:
 *
 * ```tsx
 * createPortal(<Toaster />, document.body)
 * ```
 *
 * # `style` precedence (A17)
 *
 * Consumer keys win on collision; component-managed keys provide
 * defaults that any consumer prop can override. Component-managed:
 * `transitionDuration`, `transitionTimingFunction`, `transform`
 * (for slide-in), and `opacity` (for fade-out).
 *
 * # StrictMode safety
 *
 * The `useReducedMotion` matchMedia subscription is symmetric —
 * `addEventListener` paired with `removeEventListener` in cleanup —
 * so StrictMode's double-invoke leaves listener-count at exactly 1
 * post-mount. The auto-dismiss `useEffect` per-toast is also
 * symmetric: `setTimeout` paired with `clearTimeout` in cleanup, so
 * a strict-mode double-mount does not double-fire dismiss.
 *
 * @public
 */
export function Toaster({ className, style }: ToasterProps = {}): React.ReactElement {
  const reducedMotion = useReducedMotion();
  const toasts = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const containerRef = React.useRef<HTMLElement | null>(null);

  // Read the resolved `--shell-toast-stack-max` token after mount and
  // on every render — the value is stable in practice, but rereading
  // is cheap and lets style-class swaps (theme/mode/style toggles)
  // re-sync the cap without a manual API. jsdom returns '' for var()
  // resolution, so the read silently no-ops in unit tests.
  React.useEffect(() => {
    syncStackMaxFromComputedStyle(containerRef.current);
  });

  // Build the container style. Transition keys come FIRST so consumer
  // styles (passed via `style`) win on conflict (A17). With reduced
  // motion active the transition keys are omitted entirely so jsdom
  // and computed-style checks observe an empty transition contract.
  const containerTransitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };
  const containerStyle: React.CSSProperties = { ...containerTransitionStyle, ...style };

  const containerClassName = className ? `shell-toaster ${className}` : 'shell-toaster';

  return (
    <section
      ref={containerRef}
      className={containerClassName}
      // Container-level live region. Per-toast nodes set
      // aria-live="assertive" when level === 'error' to override.
      // <section> with aria-label maps to role="region" — chosen over
      // <div role="region"> per biome's useSemanticElements rule.
      aria-live="polite"
      aria-atomic="false"
      aria-label="Notifications"
      data-testid="shell-toaster"
      style={containerStyle}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} reducedMotion={reducedMotion} />
      ))}
    </section>
  );
}

interface ToastItemProps {
  toast: ToastDescriptor;
  reducedMotion: boolean;
}

/**
 * Per-toast rendered node. Owns its own auto-dismiss timer (one
 * `useEffect` per toast — clears on unmount and on dismiss, satisfies
 * the React-19 / spec rule of "one useEffect per timer").
 */
function ToastItem({ toast, reducedMotion }: ToastItemProps): React.ReactElement {
  const level = toast.level ?? 'info';
  const ariaLive = level === 'error' ? 'assertive' : 'polite';
  const durationMs = toast.durationMs ?? DEFAULT_DURATION_MS;

  React.useEffect(() => {
    if (!Number.isFinite(durationMs)) return;
    if (durationMs <= 0) {
      dismissToast(toast.id);
      return;
    }
    const handle = window.setTimeout(() => {
      dismissToast(toast.id);
    }, durationMs);
    return () => {
      window.clearTimeout(handle);
    };
  }, [toast.id, durationMs]);

  // Per-toast inline transition style. Same A17-aware ordering as the
  // container — these keys are the component-managed defaults; any
  // consumer rendering a custom toast slot would override them via
  // their own outlet. Reduced motion omits both keys entirely.
  const itemStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };

  return (
    <div
      className="shell-toast"
      data-toast-id={toast.id}
      data-level={level}
      role={level === 'error' ? 'alert' : 'status'}
      aria-live={ariaLive}
      aria-atomic="true"
      style={itemStyle}
    >
      <div className="shell-toast-title">{toast.title}</div>
      {toast.description ? <p className="shell-toast-description">{toast.description}</p> : null}
      <button
        type="button"
        className="shell-toast-dismiss"
        aria-label="Dismiss notification"
        onClick={() => {
          dismissToast(toast.id);
        }}
      >
        ×
      </button>
    </div>
  );
}
