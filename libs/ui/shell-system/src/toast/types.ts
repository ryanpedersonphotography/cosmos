import type * as React from 'react';

/**
 * Per-toast accessibility / urgency level.
 *
 * # A18 resolution — assertion-level mapping (option chosen for Phase 1.4)
 *
 * The roadmap leaves `aria-live` assertion-level intentionally ambiguous
 * between four options (`docs/roadmap-ide-behaviors.md:378-383`):
 *
 *   1. Always-`polite`
 *   2. Always-`assertive`
 *   3. Per-toast `level?: 'info' | 'warning' | 'error'` with
 *      `error → assertive`, others → `polite`
 *   4. Role-based — `role='alert'` for errors + `aria-live='polite'` for others
 *
 * Phase 1.4 picks **option 3** (per-toast `level`):
 *
 * - Lets consumers express urgency without the primitive guessing what an
 *   "error" is, which keeps the headless contract honest (consumers know
 *   their semantics, the primitive only maps them).
 * - Avoids the always-`assertive` failure mode where every "Saved"
 *   confirmation interrupts whatever the screen-reader user was reading.
 * - Avoids the always-`polite` failure mode where genuine errors get
 *   silently queued behind ongoing announcements.
 * - The single `<Toaster>` outlet declares `aria-live="polite"` on its
 *   container (precedent: `src/panel/panel-context-menu-default.tsx:355`)
 *   and per-toast nodes set `aria-live="assertive"` to override only when
 *   their `level` is `'error'`. Inner `aria-live` overrides outer per the
 *   ARIA Live Regions spec.
 *
 * Trade-off vs. option 4 (`role='alert'` for errors): `role='alert'` would
 * make errors implicitly assertive AND give them a distinct accessibility
 * tree node, which is arguably more semantically correct — but it splits
 * the toast contract across two DOM shapes and forces consumers to reason
 * about which one they get. Option 3 keeps every toast a single uniform
 * node; consumers who want `role='alert'` semantics can compose a custom
 * outlet (Toaster is intentionally not the only renderer of the queue).
 *
 * @public
 */
export type ToastLevel = 'info' | 'warning' | 'error';

/**
 * Single toast descriptor returned in {@link UseToastResult.toasts} and
 * accepted (without `id`) by {@link UseToastResult.push}.
 *
 * @public
 */
export interface ToastDescriptor {
  /**
   * Stable id assigned by `push`. Consumers pass this to `dismiss(id)`.
   * Auto-generated when the toast was created via `push`; consumers MAY
   * supply their own to deduplicate repeated emissions.
   */
  id: string;
  /** Short single-line title. Required. */
  title: string;
  /**
   * Optional secondary line. Consumers render this as they see fit; the
   * default `<Toaster>` outlet renders it as a `<p>` below the title.
   */
  description?: string;
  /**
   * Per-toast urgency level. Maps to the rendered node's `aria-live`
   * value (`error` → `assertive`, others → `polite`). See {@link ToastLevel}
   * for the A18 rationale. Defaults to `'info'`.
   */
  level?: ToastLevel;
  /**
   * Auto-dismiss timeout in milliseconds. Defaults to the value of
   * `--shell-toast-duration` (5000 ms in the foundation tokens). Pass
   * `Number.POSITIVE_INFINITY` (or `Infinity`) to disable auto-dismiss
   * for this toast — useful for sticky errors that require explicit
   * acknowledgement.
   */
  durationMs?: number;
}

/**
 * Input shape accepted by `push`. The `id` is optional — `push` generates
 * one when omitted; consumers MAY supply their own when they want stable
 * dedup keys.
 *
 * @public
 */
export type PushToastInput = Omit<ToastDescriptor, 'id'> & { id?: string };

/**
 * Return shape of `useToast()`.
 *
 * `toasts` is a React-state array — referentially stable across renders
 * where the queue did not change. `push` / `dismiss` / `clear` are
 * `useCallback`-wrapped writers stable for the lifetime of the provider.
 *
 * @public
 */
export interface UseToastResult {
  /** Current FIFO queue, oldest-first. */
  toasts: readonly ToastDescriptor[];
  /**
   * Append a toast to the queue. Returns its id. When the queue is at
   * the cap (default 3 via `--shell-toast-stack-max`), the oldest toast
   * is dropped and a `[shell-system] useToast: queue overflow at N —
   * oldest dropped` warning is emitted in development.
   */
  push: (toast: PushToastInput) => string;
  /** Remove a toast by id. No-op when the id is not in the queue. */
  dismiss: (id: string) => void;
  /** Remove every toast from the queue. */
  clear: () => void;
}

/**
 * Props for `<Toaster>` — the single styled outlet that consumes the
 * queue and renders the visible stack.
 *
 * @public
 */
export interface ToasterProps {
  /**
   * Optional className applied to the outlet container element. The
   * outlet's stable hook class is `shell-toaster`; the consumer's
   * className is appended after it.
   */
  className?: string;
  /**
   * Additional inline styles merged onto the outlet container.
   *
   * **A17 style-precedence (load-bearing):** consumer keys win on
   * collision; component-managed keys provide defaults that any
   * consumer prop can override. The component-managed keys are
   * `transitionDuration`, `transitionTimingFunction`, `transform`
   * (for slide-in), and `opacity` (for fade-out). When `prefers-
   * reduced-motion: reduce` is active, the transition keys are omitted
   * entirely (consumer keys still flow through).
   */
  style?: React.CSSProperties;
}
