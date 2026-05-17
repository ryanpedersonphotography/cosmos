import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import * as React from 'react';

import { Reveal } from '@/disclosure';

/**
 * Reveal — mount-policy + reduced-motion contract tests.
 *
 * Per `feedback_jsdom_css_variables.md` (and confirmed by the Phase 1.2
 * pre-flight probe), jsdom cannot resolve `var(--shell-…)` substitutions in
 * `getComputedStyle`. These tests therefore assert against the CSS-text
 * invariant — the rendered element's inline `style` attribute literally
 * contains `var(--shell-dur-fast)` and `var(--shell-ease)`. Computed-style
 * proof of substitution lives in the Playwright e2e route
 * (`tests/e2e-app/e2e/reveal-mount-policy.spec.ts`).
 */

// matchMedia helper — vitest doesn't ship a jsdom matchMedia by default.
// Each test installs its own behavior (matches=true|false) via this helper.
function installMatchMedia(matches: boolean): void {
  const listeners = new Set<(ev: MediaQueryListEvent) => void>();
  const mql = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null as ((ev: MediaQueryListEvent) => void) | null,
    addEventListener: (_type: string, cb: (ev: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeEventListener: (_type: string, cb: (ev: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    addListener: (cb: (ev: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeListener: (cb: (ev: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    dispatchEvent: () => false,
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockReturnValue(mql),
  });
}

function uninstallMatchMedia(): void {
  delete (window as unknown as { matchMedia?: unknown }).matchMedia;
}

beforeEach(() => {
  // Default: reduced-motion NOT active, so the transition contract is in
  // effect. Individual tests override via installMatchMedia(true).
  installMatchMedia(false);
});

afterEach(() => {
  uninstallMatchMedia();
});

describe('Reveal — mountPolicy="lazy" (default)', () => {
  it('does NOT render children on first mount when open=false', () => {
    const { container } = render(
      <Reveal open={false}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    // No wrapper, no children — the entire subtree is absent until first show.
    expect(container.querySelector('[data-testid="child"]')).toBeNull();
    expect(container.firstChild).toBeNull();
  });

  it('mounts children on first open=true and keeps them mounted across subsequent open=false', () => {
    const { container, rerender } = render(
      <Reveal open={false}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).toBeNull();

    rerender(
      <Reveal open={true}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    const child = container.querySelector('[data-testid="child"]');
    expect(child).not.toBeNull();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.hasAttribute('hidden')).toBe(false);

    // Close again — children must remain in the DOM, just hidden.
    rerender(
      <Reveal open={false}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
    const wrapperAfterClose = container.firstElementChild as HTMLElement;
    expect(wrapperAfterClose.hasAttribute('hidden')).toBe(true);
  });

  it('default mountPolicy is "lazy" when no mountPolicy prop is supplied', () => {
    const { container, rerender } = render(
      <Reveal open={false}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    expect(container.firstChild).toBeNull();
    rerender(
      <Reveal open={true}>
        <p data-testid="child">expensive</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
  });
});

describe('Reveal — mountPolicy="always"', () => {
  it('renders children immediately regardless of open=false', () => {
    const { container } = render(
      <Reveal open={false} mountPolicy="always">
        <p data-testid="child">always</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.hasAttribute('hidden')).toBe(true);
  });

  it('toggles the `hidden` attribute as open flips', () => {
    const { container, rerender } = render(
      <Reveal open={false} mountPolicy="always">
        <p data-testid="child">always</p>
      </Reveal>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.hasAttribute('hidden')).toBe(true);

    rerender(
      <Reveal open={true} mountPolicy="always">
        <p data-testid="child">always</p>
      </Reveal>,
    );
    expect(wrapper.hasAttribute('hidden')).toBe(false);

    rerender(
      <Reveal open={false} mountPolicy="always">
        <p data-testid="child">always</p>
      </Reveal>,
    );
    expect(wrapper.hasAttribute('hidden')).toBe(true);
  });
});

describe('Reveal — mountPolicy="unmount"', () => {
  it('does not render children when open=false', () => {
    const { container } = render(
      <Reveal open={false} mountPolicy="unmount">
        <p data-testid="child">ephemeral</p>
      </Reveal>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders children when open=true and removes them entirely on open=false', () => {
    const { container, rerender } = render(
      <Reveal open={true} mountPolicy="unmount">
        <p data-testid="child">ephemeral</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();

    rerender(
      <Reveal open={false} mountPolicy="unmount">
        <p data-testid="child">ephemeral</p>
      </Reveal>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('remounts a fresh subtree on every open=true → open=false → open=true cycle', () => {
    let mountCount = 0;
    function Counter(): React.ReactElement {
      React.useEffect(() => {
        mountCount += 1;
      }, []);
      return <p data-testid="child">child</p>;
    }
    const { rerender } = render(
      <Reveal open={true} mountPolicy="unmount">
        <Counter />
      </Reveal>,
    );
    expect(mountCount).toBe(1);

    rerender(
      <Reveal open={false} mountPolicy="unmount">
        <Counter />
      </Reveal>,
    );
    // No effect runs on unmount — count stays at 1 until the next mount.
    expect(mountCount).toBe(1);

    rerender(
      <Reveal open={true} mountPolicy="unmount">
        <Counter />
      </Reveal>,
    );
    expect(mountCount).toBe(2);
  });
});

describe('Reveal — reduced-motion CSS-text invariant', () => {
  it('inline style contains `var(--shell-dur-fast)` and `var(--shell-ease)` when reduced-motion is NOT active', () => {
    installMatchMedia(false);
    const { container } = render(
      <Reveal open={true} mountPolicy="always">
        <p>body</p>
      </Reveal>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const styleText = wrapper.getAttribute('style') ?? '';
    // CSS-text invariant — jsdom can't resolve var() but we can verify the
    // literal substring is set on the inline style.
    expect(styleText).toContain('var(--shell-dur-fast)');
    expect(styleText).toContain('var(--shell-ease)');
    expect(styleText.toLowerCase()).toContain('transition-duration');
    expect(styleText.toLowerCase()).toContain('transition-timing-function');
  });

  it('inline style does NOT contain transition-duration when reduced-motion IS active', () => {
    installMatchMedia(true);
    const { container } = render(
      <Reveal open={true} mountPolicy="always">
        <p>body</p>
      </Reveal>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const styleText = wrapper.getAttribute('style') ?? '';
    expect(styleText.toLowerCase()).not.toContain('transition-duration');
    expect(styleText.toLowerCase()).not.toContain('transition-timing-function');
    expect(styleText).not.toContain('var(--shell-dur-fast)');
    expect(styleText).not.toContain('var(--shell-ease)');
  });
});

describe('Reveal — identity / mount-policy switching', () => {
  it('switching mountPolicy from "always" to "unmount" while open=false removes the children', () => {
    const { container, rerender } = render(
      <Reveal open={false} mountPolicy="always">
        <p data-testid="child">x</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();

    rerender(
      <Reveal open={false} mountPolicy="unmount">
        <p data-testid="child">x</p>
      </Reveal>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('switching mountPolicy from "unmount" to "lazy" while open=true keeps the children mounted on a subsequent open=false', () => {
    const { container, rerender } = render(
      <Reveal open={true} mountPolicy="unmount">
        <p data-testid="child">x</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();

    rerender(
      <Reveal open={true} mountPolicy="lazy">
        <p data-testid="child">x</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();

    // Lazy policy now applies — close should hide, not unmount.
    rerender(
      <Reveal open={false} mountPolicy="lazy">
        <p data-testid="child">x</p>
      </Reveal>,
    );
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.hasAttribute('hidden')).toBe(true);
  });
});

describe('Reveal — consumer props pass-through', () => {
  it('applies id and className to the wrapper', () => {
    const { container } = render(
      <Reveal open={true} mountPolicy="always" id="content-1" className="my-class">
        <p>body</p>
      </Reveal>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.id).toBe('content-1');
    expect(wrapper.className).toBe('my-class');
  });

  it('consumer styles win over Reveal transition keys on conflict', () => {
    installMatchMedia(false);
    const { container } = render(
      <Reveal
        open={true}
        mountPolicy="always"
        style={{ transitionDuration: '999ms', color: 'red' }}
      >
        <p>body</p>
      </Reveal>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const styleText = wrapper.getAttribute('style') ?? '';
    // Consumer override won on transition-duration.
    expect(styleText).toContain('999ms');
    expect(styleText).not.toContain('var(--shell-dur-fast)');
    // Reveal's transition-timing-function is untouched — consumer didn't
    // override it, so the var() literal remains.
    expect(styleText).toContain('var(--shell-ease)');
    // Non-conflicting consumer keys are merged through.
    expect(styleText).toContain('color');
  });
});
