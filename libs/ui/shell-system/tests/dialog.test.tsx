import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import * as React from 'react';

import { Dialog, useDialog } from '@/dialog';
import { getInertStrategy } from '@/dialog/inert-outside-content';

/**
 * `<Dialog>` — outlet contract tests.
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
  };
}

let mql: ReturnType<typeof installMatchMedia> | null = null;

beforeEach(() => {
  mql = installMatchMedia(false);
});

afterEach(() => {
  mql?.uninstall();
  mql = null;
});

function DialogHarness({
  initialOpen = true,
  withFocusables = true,
  consumerStyle,
  closeOnEscape,
  closeOnBackdropClick,
}: {
  initialOpen?: boolean;
  withFocusables?: boolean;
  consumerStyle?: React.CSSProperties;
  closeOnEscape?: boolean;
  closeOnBackdropClick?: boolean;
}): React.ReactElement {
  const dialog = useDialog({ defaultOpen: initialOpen, closeOnEscape, closeOnBackdropClick });
  return (
    <div data-testid="harness-root">
      <div data-testid="sibling-1">sibling 1</div>
      <button data-testid="outside-trigger" {...dialog.getTriggerProps()}>
        Open
      </button>
      <div data-testid="sibling-2">sibling 2</div>
      {dialog.open ? (
        <Dialog
          {...dialog.getDialogProps()}
          backdropProps={dialog.getBackdropProps()}
          style={consumerStyle}
        >
          {withFocusables ? (
            <>
              <button type="button" data-testid="btn-a">
                A
              </button>
              <button type="button" data-testid="btn-b">
                B
              </button>
              <button type="button" data-testid="btn-c">
                C
              </button>
            </>
          ) : (
            <p>no focusables</p>
          )}
        </Dialog>
      ) : null}
    </div>
  );
}

describe('<Dialog> — ARIA contract', () => {
  it('role=dialog + aria-modal=true on the container', () => {
    const { getByTestId } = render(<DialogHarness />);
    const dialog = getByTestId('shell-dialog');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });
});

describe('<Dialog> — focus trap (tab cycle via modulo arithmetic)', () => {
  it('Tab on the last focusable wraps to the first', () => {
    const { getByTestId } = render(<DialogHarness />);
    const a = getByTestId('btn-a') as HTMLButtonElement;
    const c = getByTestId('btn-c') as HTMLButtonElement;
    c.focus();
    expect(document.activeElement).toBe(c);
    act(() => {
      fireEvent.keyDown(getByTestId('shell-dialog'), { key: 'Tab' });
    });
    expect(document.activeElement).toBe(a);
  });

  it('Shift+Tab on the first focusable wraps to the last', () => {
    const { getByTestId } = render(<DialogHarness />);
    const a = getByTestId('btn-a') as HTMLButtonElement;
    const c = getByTestId('btn-c') as HTMLButtonElement;
    a.focus();
    expect(document.activeElement).toBe(a);
    act(() => {
      fireEvent.keyDown(getByTestId('shell-dialog'), { key: 'Tab', shiftKey: true });
    });
    expect(document.activeElement).toBe(c);
  });
});

describe('<Dialog> — outside-content inertness (A18 hybrid)', () => {
  it('siblings of the dialog get inert (or aria-hidden fallback) while open and clear on close', () => {
    const strategy = getInertStrategy();
    function CloseDriver(): React.ReactElement {
      const dialog = useDialog({ defaultOpen: true });
      return (
        <div data-testid="root">
          <div data-testid="sibling-1">a</div>
          <button type="button" data-testid="other-sibling">
            b
          </button>
          {dialog.open ? (
            <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()}>
              <button type="button" data-testid="close" onClick={dialog.hide}>
                close
              </button>
            </Dialog>
          ) : null}
        </div>
      );
    }
    const { getByTestId, queryByTestId } = render(<CloseDriver />);
    const sibling = getByTestId('sibling-1');
    const other = getByTestId('other-sibling');

    if (strategy === 'inert') {
      expect((sibling as unknown as { inert: boolean }).inert).toBe(true);
      expect((other as unknown as { inert: boolean }).inert).toBe(true);
    } else {
      expect(sibling.getAttribute('aria-hidden')).toBe('true');
      expect(other.getAttribute('aria-hidden')).toBe('true');
    }

    act(() => {
      (getByTestId('close') as HTMLButtonElement).click();
    });
    expect(queryByTestId('shell-dialog')).toBeNull();

    if (strategy === 'inert') {
      expect((sibling as unknown as { inert: boolean }).inert).toBe(false);
      expect((other as unknown as { inert: boolean }).inert).toBe(false);
    } else {
      expect(sibling.hasAttribute('aria-hidden')).toBe(false);
      expect(other.hasAttribute('aria-hidden')).toBe(false);
    }
  });
});

describe('<Dialog> — first-focusable behaviour on open', () => {
  it('with focusables → first focusable is focused', () => {
    const { getByTestId } = render(<DialogHarness />);
    expect(document.activeElement).toBe(getByTestId('btn-a'));
  });

  it('without focusables → the dialog container itself is focused (tabIndex=-1 fallback)', () => {
    const { getByTestId } = render(<DialogHarness withFocusables={false} />);
    expect(document.activeElement).toBe(getByTestId('shell-dialog'));
  });
});

describe('<Dialog> — backdrop click', () => {
  it('clicking the backdrop closes by default', () => {
    const { getByTestId, queryByTestId } = render(<DialogHarness />);
    const backdrop = getByTestId('shell-dialog-backdrop');
    act(() => {
      fireEvent.click(backdrop);
    });
    expect(queryByTestId('shell-dialog')).toBeNull();
  });

  it('closeOnBackdropClick={false} prevents close', () => {
    const { getByTestId } = render(<DialogHarness closeOnBackdropClick={false} />);
    const backdrop = getByTestId('shell-dialog-backdrop');
    act(() => {
      fireEvent.click(backdrop);
    });
    expect(getByTestId('shell-dialog')).toBeInTheDocument();
  });
});

describe('<Dialog> — A17 consumer style precedence', () => {
  it("style={{ position: 'absolute' }} wins over component-managed position:fixed", () => {
    // Component-managed style strategy: <Dialog> spreads consumer style
    // AFTER its own component-managed defaults so consumer keys win on
    // collision. We pass `position: 'absolute'` (an unambiguous test
    // value — the component never emits absolute itself, only fixed via
    // CSS), then assert the rendered DOM uses absolute.
    //
    // NOTE: <Dialog> does NOT emit `position` inline — `position: fixed`
    // comes from the .shell-dialog CSS rule. The A17 contract here is
    // proven by the consumer's inline `position: absolute` landing in
    // the style attribute (where, per CSS specificity, an inline declaration
    // always wins over a class rule). The verbatim phrase pinned in
    // DialogProps['style'] JSDoc remains the source of truth on the
    // semantic contract; this test pins the wiring.
    const { getByTestId } = render(<DialogHarness consumerStyle={{ position: 'absolute' }} />);
    const dialog = getByTestId('shell-dialog');
    expect(dialog.style.position).toBe('absolute');
  });
});

describe('<Dialog> — motion CSS-text invariant', () => {
  it('backdrop inline style contains var(--shell-dur-fast) and var(--shell-ease) when motion enabled', () => {
    const { getByTestId } = render(<DialogHarness />);
    const backdrop = getByTestId('shell-dialog-backdrop');
    const styleAttr = backdrop.getAttribute('style') ?? '';
    expect(styleAttr).toContain('var(--shell-dur-fast)');
    expect(styleAttr).toContain('var(--shell-ease)');
  });

  it('container inline style contains var(--shell-dur-fast) and var(--shell-ease) when motion enabled', () => {
    const { getByTestId } = render(<DialogHarness />);
    const dialog = getByTestId('shell-dialog');
    const styleAttr = dialog.getAttribute('style') ?? '';
    expect(styleAttr).toContain('var(--shell-dur-fast)');
    expect(styleAttr).toContain('var(--shell-ease)');
  });
});

describe('<Dialog> — reduced motion smoke', () => {
  it('omits transition keys when prefers-reduced-motion: reduce', () => {
    mql?.uninstall();
    mql = installMatchMedia(true);
    const { getByTestId } = render(<DialogHarness />);
    const dialog = getByTestId('shell-dialog');
    const backdrop = getByTestId('shell-dialog-backdrop');
    expect(dialog.getAttribute('style') ?? '').not.toContain('var(--shell-dur-fast)');
    expect(backdrop.getAttribute('style') ?? '').not.toContain('var(--shell-dur-fast)');
  });
});

describe('<Dialog> — StrictMode double-mount safety', () => {
  it('does NOT leave inert state on siblings after mount → unmount → remount cycle', () => {
    // Repros the StrictMode failure mode: install/dispose pairs must be
    // symmetric so a remount under StrictMode lands at the same steady
    // state. We mount, unmount, remount, then close — and assert siblings
    // are not stuck inert.
    function CloseDriver(): React.ReactElement {
      const dialog = useDialog({ defaultOpen: true });
      return (
        <div>
          <div data-testid="sibling-1">a</div>
          {dialog.open ? (
            <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()}>
              <button type="button" data-testid="close" onClick={dialog.hide}>
                close
              </button>
            </Dialog>
          ) : null}
        </div>
      );
    }
    const { getByTestId } = render(
      <React.StrictMode>
        <CloseDriver />
      </React.StrictMode>,
    );
    act(() => {
      (getByTestId('close') as HTMLButtonElement).click();
    });
    const sibling = getByTestId('sibling-1');
    const strategy = getInertStrategy();
    if (strategy === 'inert') {
      expect((sibling as unknown as { inert: boolean }).inert).toBe(false);
    } else {
      expect(sibling.hasAttribute('aria-hidden')).toBe(false);
    }
  });
});
