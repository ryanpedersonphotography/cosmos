import * as React from 'react';

/**
 * Mount-policy options for {@link Reveal}.
 *
 * @public
 */
export type RevealMountPolicy = 'lazy' | 'always' | 'unmount';

/**
 * Props for {@link Reveal}.
 *
 * @public
 */
export interface RevealProps {
  /**
   * Whether the content is currently visible. When `false`, the content is
   * either kept mounted with `hidden` set (for `mountPolicy="lazy"` after a
   * first show, or for `mountPolicy="always"`) or unmounted entirely (for
   * `mountPolicy="unmount"`, or for `mountPolicy="lazy"` before the first
   * show).
   */
  open: boolean;
  /**
   * Mount strategy.
   *
   * - `"lazy"` (default): mount on first `open=true`; keep mounted thereafter
   *   and toggle the `hidden` attribute on subsequent close/open cycles. Best
   *   for content with expensive initialization that should be paid once but
   *   not when never shown.
   * - `"always"`: mount immediately on first render regardless of `open` and
   *   toggle the `hidden` attribute. Best when the content participates in
   *   pre-warmed state (refs, focus management) before its first reveal.
   * - `"unmount"`: mount only while `open=true`; unmount entirely on close.
   *   The subtree fully re-mounts on the next show. Best when keeping the
   *   subtree mounted has a real cost (heavy DOM, listeners, network).
   *
   * @defaultValue `"lazy"`
   */
  mountPolicy?: RevealMountPolicy;
  /**
   * Optional className applied to the wrapper element. Reveal does NOT inject
   * any class names of its own.
   */
  className?: string;
  /**
   * Optional id applied to the wrapper element (typically the `id` from
   * `useDisclosure().getContentProps()` to match `aria-controls`).
   */
  id?: string;
  /**
   * Additional inline styles merged onto the wrapper. Reveal sets
   * `transition-duration` and `transition-timing-function` to the project's
   * existing motion tokens (`--shell-dur-fast`, `--shell-ease`) when
   * `prefers-reduced-motion: reduce` is not active; consumer styles always
   * win on conflict (consumer styles are spread AFTER the transition keys).
   */
  style?: React.CSSProperties;
  /** Children to reveal. */
  children?: React.ReactNode;
}

/**
 * Reads the `prefers-reduced-motion: reduce` media query in a way that
 * survives both SSR (no `window`) and jsdom (where `matchMedia` may not be
 * present). Returns `false` if either of those gates fail, so the default
 * path always applies the transition.
 */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const subscribe = React.useCallback((onChange: () => void) => {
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
  const getSnapshot = React.useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  }, []);
  // SSR snapshot — always assume motion is NOT reduced on the server so the
  // server-rendered markup matches the most common client. Hydration
  // mismatch is avoided because `useSyncExternalStore` performs a
  // post-hydration re-check.
  const getServerSnapshot = React.useCallback(() => false, []);
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Mount-policy wrapper that pairs with {@link useDisclosure}.
 *
 * Consumes the existing motion tokens (`--shell-dur-fast`, `--shell-ease`)
 * for transition timing — does NOT author new tokens. Honors
 * `prefers-reduced-motion: reduce` by skipping the transition entirely.
 *
 * `Reveal` is intentionally minimal: it owns the mount lifecycle and toggles
 * the `hidden` attribute, but it does NOT animate any property itself.
 * Consumers wrap their own height/transform/opacity animation around or
 * inside the revealed subtree if they want a visual transition; the
 * `transition-duration` / `transition-timing-function` Reveal sets are the
 * baseline for any transitions the consumer's CSS declares.
 *
 * @example
 * ```tsx
 * import { Reveal, useDisclosure } from 'shell-system';
 *
 * function Drawer() {
 *   const { open, getTriggerProps } = useDisclosure();
 *   return (
 *     <>
 *       <button {...getTriggerProps()}>Toggle</button>
 *       <Reveal open={open} mountPolicy="lazy">
 *         <div>Expensive subtree</div>
 *       </Reveal>
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function Reveal({
  open,
  mountPolicy = 'lazy',
  className,
  id,
  style,
  children,
}: RevealProps): React.ReactElement | null {
  const reducedMotion = useReducedMotion();

  // Track whether we've ever been `open=true` — drives the `lazy` policy's
  // "mount on first show, keep mounted thereafter" contract.
  const [hasOpened, setHasOpened] = React.useState<boolean>(open);
  if (open && !hasOpened) {
    // Render-phase update is safe here: it's idempotent (only fires once
    // until a remount) and avoids the useEffect-induced double render that
    // would otherwise flash the not-yet-mounted state for one frame.
    setHasOpened(true);
  }

  // Pick what to render based on mount policy.
  let shouldRender: boolean;
  switch (mountPolicy) {
    case 'always':
      shouldRender = true;
      break;
    case 'unmount':
      shouldRender = open;
      break;
    default:
      // 'lazy' — mount on first show, keep mounted thereafter.
      shouldRender = hasOpened;
      break;
  }

  if (!shouldRender) {
    return null;
  }

  // Build the wrapper style. Transition keys come FIRST so consumer styles
  // (passed via `style`) win on conflict. With reduced motion active the
  // transition keys are omitted entirely so jsdom and computed-style checks
  // observe an empty transition contract.
  //
  // Per `feedback_jsdom_css_variables.md`: jsdom cannot resolve `var()`.
  // The CSS-text invariant tests assert the literal `var(--shell-dur-fast)`
  // / `var(--shell-ease)` substrings appear in the rendered inline style;
  // computed-style proofs live in the Playwright e2e route.
  const transitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };

  const mergedStyle: React.CSSProperties = { ...transitionStyle, ...style };

  // `hidden` is set when the wrapper is mounted but the consumer wants it
  // not visible — that's the `lazy` (post-first-show) and `always` paths.
  const hidden = !open;

  return (
    <div id={id} className={className} hidden={hidden} style={mergedStyle}>
      {children}
    </div>
  );
}
