import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import * as React from 'react';

import { Tooltip, useTooltip, computePosition } from '@/tooltip';
import type { TooltipPlacement } from '@/tooltip';

/**
 * `<Tooltip>` outlet contract + `computePosition` math tests.
 *
 * Per `feedback_jsdom_css_variables.md`: jsdom cannot resolve `var()`
 * substitutions. We assert against the CSS-text invariant for motion
 * (literal `var(--shell-dur-fast)` / `var(--shell-ease)` in inline
 * style) and rely on Playwright (`tests/e2e-app/.../tooltip.tsx`) for
 * computed-style proof.
 */

function installMatchMedia(matches: boolean): { uninstall: () => void } {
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
});

function TooltipHarness({
  defaultOpen = true,
  consumerStyle,
  placement,
}: {
  defaultOpen?: boolean;
  consumerStyle?: React.CSSProperties;
  placement?: TooltipPlacement;
}): React.ReactElement {
  const tooltip = useTooltip({ placement });
  const { show } = tooltip;
  React.useEffect(() => {
    if (defaultOpen) show();
  }, [defaultOpen, show]);
  return (
    <>
      <button data-testid="trigger" type="button" {...tooltip.getTriggerProps()}>
        trigger
      </button>
      <Tooltip {...tooltip.getTooltipProps()} style={consumerStyle}>
        tooltip text
      </Tooltip>
    </>
  );
}

describe('<Tooltip> — ARIA contract', () => {
  it("role='tooltip' on the outlet", () => {
    const { getByTestId } = render(<TooltipHarness />);
    const outlet = getByTestId('shell-tooltip');
    expect(outlet.getAttribute('role')).toBe('tooltip');
  });

  it('outlet is not rendered when hidden (closed)', () => {
    const { queryByTestId } = render(<TooltipHarness defaultOpen={false} />);
    expect(queryByTestId('shell-tooltip')).toBeNull();
  });
});

describe('<Tooltip> — A17 consumer style precedence', () => {
  it('consumer style={{ top: "10px" }} wins over component-managed positioning', () => {
    // Component-managed style strategy: <Tooltip> spreads consumer style
    // AFTER its own component-managed defaults so consumer keys win on
    // collision. The verbatim phrase pinned in TooltipProps['style'] JSDoc
    // remains the source of truth on the semantic contract; this test
    // pins the wiring.
    //
    // We pass `top: '10px'` because top/left are the highest-collision
    // surface for a positioned tooltip (per probe #6, spec line 664).
    // Component-managed top would normally come from the hook's computed
    // coords; the consumer override must beat it.
    const { getByTestId } = render(<TooltipHarness consumerStyle={{ top: '10px' }} />);
    const outlet = getByTestId('shell-tooltip');
    expect(outlet.style.top).toBe('10px');
  });
});

describe('<Tooltip> — motion CSS-text invariant', () => {
  it('inline style contains var(--shell-dur-fast) and var(--shell-ease) when motion enabled', () => {
    const { getByTestId } = render(<TooltipHarness />);
    const outlet = getByTestId('shell-tooltip');
    const styleAttr = outlet.getAttribute('style') ?? '';
    expect(styleAttr).toContain('var(--shell-dur-fast)');
    expect(styleAttr).toContain('var(--shell-ease)');
  });

  it('omits transition keys when prefers-reduced-motion: reduce', () => {
    mql?.uninstall();
    mql = installMatchMedia(true);
    const { getByTestId } = render(<TooltipHarness />);
    const outlet = getByTestId('shell-tooltip');
    expect(outlet.getAttribute('style') ?? '').not.toContain('var(--shell-dur-fast)');
  });
});

describe('computePosition — placement math', () => {
  function makeMockEl(rect: Partial<DOMRect> & { width: number; height: number }): HTMLElement {
    const el = document.createElement('div');
    const merged: DOMRect = {
      x: rect.x ?? rect.left ?? 0,
      y: rect.y ?? rect.top ?? 0,
      top: rect.top ?? 0,
      left: rect.left ?? 0,
      right: rect.right ?? (rect.left ?? 0) + rect.width,
      bottom: rect.bottom ?? (rect.top ?? 0) + rect.height,
      width: rect.width,
      height: rect.height,
      toJSON: () => ({}),
    };
    el.getBoundingClientRect = () => merged;
    return el;
  }

  it("placement='top' positions tooltip above the anchor with horizontal center alignment", () => {
    // anchor at top=200, left=100, 50×20 → centered tooltip 80×30 → 8px offset
    const anchor = makeMockEl({ top: 200, left: 100, width: 50, height: 20 });
    const tooltip = makeMockEl({ top: 0, left: 0, width: 80, height: 30 });
    const result = computePosition(anchor, tooltip, 'top', 8);
    // top: anchor.top - tooltipHeight - offset = 200 - 30 - 8 = 162
    expect(result.top).toBe(162);
    // left: anchor.left + (anchor.width - tooltipWidth) / 2 = 100 + (50-80)/2 = 85
    expect(result.left).toBe(85);
    expect(result.placement).toBe('top');
  });

  it("placement='bottom' positions tooltip below the anchor", () => {
    const anchor = makeMockEl({ top: 200, left: 100, width: 50, height: 20 });
    const tooltip = makeMockEl({ top: 0, left: 0, width: 80, height: 30 });
    const result = computePosition(anchor, tooltip, 'bottom', 8);
    // top: anchor.bottom + offset = 220 + 8 = 228
    expect(result.top).toBe(228);
    expect(result.left).toBe(85);
    expect(result.placement).toBe('bottom');
  });

  it("placement='left' positions tooltip to the left with vertical center alignment", () => {
    const anchor = makeMockEl({ top: 200, left: 100, width: 50, height: 20 });
    const tooltip = makeMockEl({ top: 0, left: 0, width: 80, height: 30 });
    const result = computePosition(anchor, tooltip, 'left', 8);
    // left: anchor.left - tooltipWidth - offset = 100 - 80 - 8 = 12
    expect(result.left).toBe(12);
    // top: anchor.top + (anchor.height - tooltipHeight) / 2 = 200 + (20-30)/2 = 195
    expect(result.top).toBe(195);
    expect(result.placement).toBe('left');
  });

  it("placement='right' positions tooltip to the right", () => {
    const anchor = makeMockEl({ top: 200, left: 100, width: 50, height: 20 });
    const tooltip = makeMockEl({ top: 0, left: 0, width: 80, height: 30 });
    const result = computePosition(anchor, tooltip, 'right', 8);
    // left: anchor.right + offset = 150 + 8 = 158
    expect(result.left).toBe(158);
    expect(result.top).toBe(195);
    expect(result.placement).toBe('right');
  });

  it("placement='auto' picks the side with the most viewport room", () => {
    // window.innerWidth/Height in jsdom defaults to 1024×768.
    // Anchor near the bottom — room above is bigger → resolves to 'top'.
    const anchor = makeMockEl({ top: 700, left: 500, width: 50, height: 20 });
    const tooltip = makeMockEl({ top: 0, left: 0, width: 80, height: 30 });
    const result = computePosition(anchor, tooltip, 'auto', 8);
    expect(result.placement).toBe('top');
  });
});
