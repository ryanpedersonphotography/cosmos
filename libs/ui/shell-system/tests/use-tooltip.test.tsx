import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import * as React from 'react';

import { useTooltip } from '@/tooltip';
import type { UseTooltipOptions, UseTooltipResult } from '@/tooltip';

/**
 * `useTooltip` — headless hover/focus tooltip hook. Tests pin:
 *   - `aria-describedby` ↔ tooltip id wiring;
 *   - hover delay (show + hide) via fake timers;
 *   - focus is immediate (no delay either way);
 *   - hover-AND-focus OR (either active keeps tooltip open);
 *   - escape-to-dismiss (A18);
 *   - reduced motion bypasses both delays;
 *   - StrictMode double-mount leaves escape listener count at 1.
 *
 * Fake-timer pattern lifted from `tests/use-toast.test.tsx:134` (precedent
 * established in Phase 1.4).
 */

function installMatchMedia(matches: boolean): {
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
  vi.useRealTimers();
});

function HookHarness({
  options,
  onResult,
}: {
  options?: UseTooltipOptions;
  onResult?: (result: UseTooltipResult) => void;
}): React.ReactElement {
  const result = useTooltip(options);
  React.useEffect(() => {
    onResult?.(result);
  });
  const triggerProps = result.getTriggerProps();
  const tooltipProps = result.getTooltipProps();
  return (
    <>
      <button data-testid="trigger" type="button" {...triggerProps}>
        trigger
      </button>
      <div data-testid="tooltip" {...tooltipProps}>
        text
      </div>
    </>
  );
}

describe('useTooltip — aria-describedby wiring', () => {
  it('getTriggerProps().aria-describedby matches getTooltipProps().id', () => {
    const { getByTestId } = render(<HookHarness />);
    const trigger = getByTestId('trigger');
    const tooltip = getByTestId('tooltip');
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(tooltip.id).toBeTruthy();
  });

  it('accepts a consumer-supplied id and reuses it', () => {
    const { getByTestId } = render(<HookHarness options={{ id: 'custom-tip' }} />);
    expect(getByTestId('trigger').getAttribute('aria-describedby')).toBe('custom-tip');
    expect(getByTestId('tooltip').id).toBe('custom-tip');
  });
});

describe('useTooltip — hover with fake timers', () => {
  it('mouseenter → after showDelayMs → open; mouseleave → after hideDelayMs → closed', () => {
    vi.useFakeTimers();
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ showDelayMs: 300, hideDelayMs: 200 }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const trigger = getByTestId('trigger');
    expect(captured?.open).toBe(false);

    act(() => {
      fireEvent.mouseEnter(trigger);
    });
    expect(captured?.open).toBe(false);

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(captured?.open).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(captured?.open).toBe(true);

    act(() => {
      fireEvent.mouseLeave(trigger);
    });
    expect(captured?.open).toBe(true);

    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(captured?.open).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(captured?.open).toBe(false);
  });
});

describe('useTooltip — focus is immediate', () => {
  it('focus → opens immediately (no delay); blur → closes immediately', () => {
    vi.useFakeTimers();
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ showDelayMs: 1000, hideDelayMs: 1000 }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const trigger = getByTestId('trigger');
    expect(captured?.open).toBe(false);

    act(() => {
      fireEvent.focus(trigger);
    });
    // No timer advance — focus opens immediately even though show-delay is 1000ms.
    expect(captured?.open).toBe(true);

    act(() => {
      fireEvent.blur(trigger);
    });
    expect(captured?.open).toBe(false);
  });
});

describe('useTooltip — hover-AND-focus OR semantics', () => {
  it('focus then mouseleave while focus still active → stays open', () => {
    vi.useFakeTimers();
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ showDelayMs: 10, hideDelayMs: 10 }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const trigger = getByTestId('trigger');

    // Focus opens immediately.
    act(() => {
      fireEvent.focus(trigger);
    });
    expect(captured?.open).toBe(true);

    // Mouseenter, advance show-delay → hovered=true (no-op visible).
    act(() => {
      fireEvent.mouseEnter(trigger);
    });
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(captured?.open).toBe(true);

    // Mouseleave with focus still on the trigger → hide-delay fires but
    // focus keeps it open.
    act(() => {
      fireEvent.mouseLeave(trigger);
    });
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(captured?.open).toBe(true);

    // Blur after mouse already gone → both channels false → closes.
    act(() => {
      fireEvent.blur(trigger);
    });
    expect(captured?.open).toBe(false);
  });

  it('blur while still hovered → stays open', () => {
    vi.useFakeTimers();
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ showDelayMs: 10, hideDelayMs: 10 }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const trigger = getByTestId('trigger');

    act(() => {
      fireEvent.mouseEnter(trigger);
    });
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(captured?.open).toBe(true);

    act(() => {
      fireEvent.focus(trigger);
    });
    expect(captured?.open).toBe(true);

    // Blur — hovered still true → tooltip stays open.
    act(() => {
      fireEvent.blur(trigger);
    });
    expect(captured?.open).toBe(true);

    // Mouseleave + advance hide-delay → both channels false → closes.
    act(() => {
      fireEvent.mouseLeave(trigger);
    });
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(captured?.open).toBe(false);
  });
});

describe('useTooltip — A18 escape-to-dismiss', () => {
  it('Escape on window dismisses an open tooltip', () => {
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    act(() => {
      fireEvent.focus(getByTestId('trigger'));
    });
    expect(captured?.open).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(captured?.open).toBe(false);
  });

  it('Escape while closed is a no-op (listener only attached while open)', () => {
    let captured: UseTooltipResult | undefined;
    render(
      <HookHarness
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    expect(captured?.open).toBe(false);
    // No throw, no state change.
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(captured?.open).toBe(false);
  });
});

describe('useTooltip — reduced motion bypasses delays', () => {
  it('mouseenter opens immediately when prefers-reduced-motion: reduce', () => {
    mql?.uninstall();
    mql = installMatchMedia(true);
    vi.useFakeTimers();
    let captured: UseTooltipResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ showDelayMs: 1000, hideDelayMs: 1000 }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const trigger = getByTestId('trigger');
    act(() => {
      fireEvent.mouseEnter(trigger);
    });
    // No timer advance — reduced motion bypasses the 1000ms show delay.
    expect(captured?.open).toBe(true);

    act(() => {
      fireEvent.mouseLeave(trigger);
    });
    expect(captured?.open).toBe(false);
  });
});

describe('useTooltip — StrictMode double-mount safety', () => {
  it('escape listener count === 1 after StrictMode mount → unmount → remount', () => {
    // Spy on window.add/removeEventListener for 'keydown' to count
    // attached escape listeners. The pattern mirrors the precedent
    // established for global-listener hooks in Phase 1.2 (per lessons.md
    // entry for 1.2).
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    let captured: UseTooltipResult | undefined;
    const { getByTestId, unmount } = render(
      <React.StrictMode>
        <HookHarness
          onResult={(r) => {
            captured = r;
          }}
        />
      </React.StrictMode>,
    );
    // Open the tooltip — this triggers the [open] effect that attaches
    // the keydown listener.
    act(() => {
      fireEvent.focus(getByTestId('trigger'));
    });
    expect(captured?.open).toBe(true);

    const keydownAdds = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    const keydownRemoves = removeSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    // Net attachment count must be exactly 1 (one live listener) after
    // StrictMode's double-mount → unmount → mount cycle settles.
    expect(keydownAdds - keydownRemoves).toBe(1);

    // Close → the listener must be torn down (net 0).
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(captured?.open).toBe(false);
    const keydownAdds2 = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    const keydownRemoves2 = removeSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    expect(keydownAdds2 - keydownRemoves2).toBe(0);

    unmount();
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

describe('useTooltip — imperative show/hide', () => {
  it('show() forces open; hide() forces closed regardless of hover/focus', () => {
    let captured: UseTooltipResult | undefined;
    render(
      <HookHarness
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    expect(captured?.open).toBe(false);
    act(() => {
      captured?.show();
    });
    expect(captured?.open).toBe(true);
    act(() => {
      captured?.hide();
    });
    expect(captured?.open).toBe(false);
  });
});
