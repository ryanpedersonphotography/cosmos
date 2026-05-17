import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import * as React from 'react';

import { Toaster, useToast } from '@/toast';
import { __resetForTesting } from '@/toast/toast-context';

/**
 * `<Toaster>` — outlet contract tests.
 *
 * Per `feedback_jsdom_css_variables.md`: jsdom cannot resolve `var()`
 * substitutions. We assert against the CSS-text invariant for motion
 * (literal `var(--shell-dur-fast)` / `var(--shell-ease)` in inline
 * style) and rely on the Playwright e2e route for computed-style
 * proof of substitution.
 */

function installMatchMedia(matches: boolean): {
  trigger: (next: boolean) => void;
  uninstall: () => void;
  listenerCount: () => number;
} {
  const listeners = new Set<(ev: MediaQueryListEvent) => void>();
  const mql: MediaQueryList = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: ((_type: string, cb: EventListener) => {
      listeners.add(cb);
    }) as MediaQueryList['addEventListener'],
    removeEventListener: ((_type: string, cb: EventListener) => {
      listeners.delete(cb);
    }) as MediaQueryList['removeEventListener'],
    addListener: ((cb: (ev: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    }) as MediaQueryList['addListener'],
    removeListener: ((cb: (ev: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    }) as MediaQueryList['removeListener'],
    dispatchEvent: () => false,
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation(() => mql),
  });
  return {
    trigger(next: boolean): void {
      (mql as { matches: boolean }).matches = next;
      for (const cb of listeners) cb({ matches: next } as MediaQueryListEvent);
    },
    uninstall(): void {
      delete (window as unknown as { matchMedia?: unknown }).matchMedia;
    },
    listenerCount: () => listeners.size,
  };
}

let mql: ReturnType<typeof installMatchMedia> | null = null;

beforeEach(() => {
  __resetForTesting();
  mql = installMatchMedia(false);
});

afterEach(() => {
  mql?.uninstall();
  mql = null;
  __resetForTesting();
});

describe('<Toaster> — aria-live contract (A18 resolution)', () => {
  it('outlet container declares aria-live="polite" (precedent: panel-context-menu-default)', () => {
    const { getByTestId } = render(<Toaster />);
    const container = getByTestId('shell-toaster');
    expect(container.getAttribute('aria-live')).toBe('polite');
    // <section aria-label="…"> implicitly maps to role="region" per WAI-ARIA.
    expect(container.tagName).toBe('SECTION');
    expect(container.getAttribute('aria-label')).toBe('Notifications');
  });

  it('per-toast node inherits polite unless level === "error"', () => {
    function Driver(): React.ReactElement {
      const { push } = useToast();
      React.useEffect(() => {
        push({ id: 'info', title: 'Info', level: 'info' });
        push({ id: 'warn', title: 'Warn', level: 'warning' });
        push({ id: 'err', title: 'Err', level: 'error' });
      }, [push]);
      return <Toaster />;
    }
    const { container } = render(<Driver />);
    const info = container.querySelector('[data-toast-id="info"]')!;
    const warn = container.querySelector('[data-toast-id="warn"]')!;
    const err = container.querySelector('[data-toast-id="err"]')!;
    expect(info.getAttribute('aria-live')).toBe('polite');
    expect(warn.getAttribute('aria-live')).toBe('polite');
    // Error overrides — inner aria-live beats outer per ARIA spec.
    expect(err.getAttribute('aria-live')).toBe('assertive');
    // Error also gets role=alert; non-error gets role=status.
    expect(err.getAttribute('role')).toBe('alert');
    expect(info.getAttribute('role')).toBe('status');
  });
});

describe('<Toaster> — FIFO ordering', () => {
  it('renders queued toasts in push order', () => {
    function Driver(): React.ReactElement {
      const { push } = useToast();
      React.useEffect(() => {
        push({ id: 'a', title: 'A' });
        push({ id: 'b', title: 'B' });
        push({ id: 'c', title: 'C' });
      }, [push]);
      return <Toaster />;
    }
    const { container } = render(<Driver />);
    const ids = Array.from(container.querySelectorAll('[data-toast-id]')).map((n) =>
      n.getAttribute('data-toast-id'),
    );
    expect(ids).toEqual(['a', 'b', 'c']);
  });
});

describe('<Toaster> — A17 consumer-style precedence (REQUIRED)', () => {
  it('consumer style key wins on collision with component-managed default', () => {
    // Verbatim test pattern per A17 conventions: pass a colliding `style`
    // key and assert the rendered DOM uses the consumer value (`99px`),
    // not the component-managed default.
    const { getByTestId } = render(<Toaster style={{ transform: 'translateX(99px)' }} />);
    const container = getByTestId('shell-toaster');
    const styleText = container.getAttribute('style') ?? '';
    expect(styleText).toContain('99px');
    expect(styleText).toContain('translateX(99px)');
  });

  it('non-colliding consumer keys merge through alongside component-managed keys', () => {
    const { getByTestId } = render(
      <Toaster style={{ bottom: '20px', color: 'rgb(0, 128, 255)' }} />,
    );
    const container = getByTestId('shell-toaster');
    const styleText = container.getAttribute('style') ?? '';
    // Consumer keys flow through.
    expect(styleText.toLowerCase()).toContain('bottom');
    expect(styleText.toLowerCase()).toContain('color');
    // Component-managed motion keys still present (motion ON in this test).
    expect(styleText).toContain('var(--shell-dur-fast)');
    expect(styleText).toContain('var(--shell-ease)');
  });
});

describe('<Toaster> — CSS-text invariant for motion tokens', () => {
  it('container inline style literally contains var(--shell-dur-fast) and var(--shell-ease) when motion is enabled', () => {
    const { getByTestId } = render(<Toaster />);
    const container = getByTestId('shell-toaster');
    const styleText = container.getAttribute('style') ?? '';
    expect(styleText).toContain('var(--shell-dur-fast)');
    expect(styleText).toContain('var(--shell-ease)');
    expect(styleText.toLowerCase()).toContain('transition-duration');
    expect(styleText.toLowerCase()).toContain('transition-timing-function');
  });
});

describe('<Toaster> — reduced motion', () => {
  it('inline style omits transition keys when prefers-reduced-motion: reduce is active', () => {
    mql?.uninstall();
    mql = installMatchMedia(true);
    const { getByTestId } = render(<Toaster />);
    const container = getByTestId('shell-toaster');
    const styleText = container.getAttribute('style') ?? '';
    expect(styleText.toLowerCase()).not.toContain('transition-duration');
    expect(styleText.toLowerCase()).not.toContain('transition-timing-function');
    expect(styleText).not.toContain('var(--shell-dur-fast)');
    expect(styleText).not.toContain('var(--shell-ease)');
  });
});

describe('<Toaster> — StrictMode double-mount (matchMedia listener)', () => {
  it('mount → cleanup → re-mount leaves exactly one matchMedia listener active (carry-forward from 1.2/1.3)', () => {
    // Render under StrictMode — React 19 invokes effects twice on mount
    // in development. The useReducedMotion hook attaches a matchMedia
    // listener; without symmetric cleanup the second mount would leak a
    // listener, pinning the count at 2.
    render(
      <React.StrictMode>
        <Toaster />
      </React.StrictMode>,
    );
    // The matchMedia stub keeps a per-mql listener set; useSyncExternal-
    // Store may attach one listener for the active subscription. After
    // strict-mode mount → cleanup → re-mount, the count should be 1
    // (NOT 2 — that would mean the first listener leaked).
    expect(mql?.listenerCount()).toBe(1);
  });
});

describe('<Toaster> — dismiss button', () => {
  it('clicking the dismiss button removes the toast from the queue', () => {
    function Driver(): React.ReactElement {
      const { push } = useToast();
      React.useEffect(() => {
        push({ id: 'only', title: 'Only' });
      }, [push]);
      return <Toaster />;
    }
    const { container, getByRole } = render(<Driver />);
    expect(container.querySelector('[data-toast-id="only"]')).not.toBeNull();
    act(() => {
      getByRole('button', { name: 'Dismiss notification' }).click();
    });
    expect(container.querySelector('[data-toast-id="only"]')).toBeNull();
  });
});

describe('<Toaster> — className pass-through', () => {
  it('appends the consumer className after the stable shell-toaster hook class', () => {
    const { getByTestId } = render(<Toaster className="my-custom-toaster" />);
    const container = getByTestId('shell-toaster');
    expect(container.className).toBe('shell-toaster my-custom-toaster');
  });
});
