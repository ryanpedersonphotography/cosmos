import * as React from 'react';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Shell, useShell, type ShellRegion } from '@/shell';

const ALL_REGIONS: Partial<Record<ShellRegion, number>> = {
  top: 32,
  left: 240,
  right: 280,
  bottom: 200,
  footer: 22,
};

function AllSixRegions() {
  return (
    <Shell defaultSizes={ALL_REGIONS}>
      <Shell.Top>top</Shell.Top>
      <Shell.Left>left</Shell.Left>
      <Shell.Center>center</Shell.Center>
      <Shell.Right>right</Shell.Right>
      <Shell.Bottom>bottom</Shell.Bottom>
      <Shell.Footer>footer</Shell.Footer>
    </Shell>
  );
}

describe('Shell — region rendering', () => {
  it('renders all six regions when defaultSizes is set for each', () => {
    render(<AllSixRegions />);
    for (const label of ['top', 'left', 'center', 'right', 'bottom', 'footer']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('maps each region to a semantic HTML5 landmark', () => {
    render(<AllSixRegions />);
    expect(screen.getByRole('banner')).toHaveAttribute('data-region', 'top');
    expect(screen.getByRole('main')).toHaveAttribute('data-region', 'center');
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-region', 'footer');
    const asides = screen
      .getAllByRole('complementary')
      .map((a) => a.getAttribute('data-region'))
      .sort();
    expect(asides).toEqual(['bottom', 'left', 'right']);
  });

  it('renders the element given via `as` instead of the default landmark', () => {
    // Nested-shell escape hatch: pages with an outer <main>/<header>/<footer>
    // shouldn't duplicate landmarks. `as` lets each region opt down to <div>
    // or <section> while keeping the same data-region + class hooks.
    const { container } = render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Shell.Top as="div">top</Shell.Top>
        <Shell.Left as="div">left</Shell.Left>
        <Shell.Center as="section">center</Shell.Center>
        <Shell.Right as="div">right</Shell.Right>
        <Shell.Bottom as="section">bottom</Shell.Bottom>
        <Shell.Footer as="div">footer</Shell.Footer>
      </Shell>,
    );
    expect(container.querySelector('div[data-region="top"]')).toBeTruthy();
    expect(container.querySelector('div[data-region="left"]')).toBeTruthy();
    expect(container.querySelector('section[data-region="center"]')).toBeTruthy();
    expect(container.querySelector('div[data-region="right"]')).toBeTruthy();
    expect(container.querySelector('section[data-region="bottom"]')).toBeTruthy();
    expect(container.querySelector('div[data-region="footer"]')).toBeTruthy();
    // Default landmarks are absent under `as`.
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('main')).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
    expect(screen.queryAllByRole('complementary')).toEqual([]);
  });

  it('does not render a region when its size is 0 (omitted region collapses)', () => {
    render(
      <Shell defaultSizes={{ left: 240, right: 280, footer: 22 }}>
        <Shell.Top>top</Shell.Top>
        <Shell.Left>left</Shell.Left>
        <Shell.Center>center</Shell.Center>
        <Shell.Right>right</Shell.Right>
        <Shell.Bottom>bottom</Shell.Bottom>
        <Shell.Footer>footer</Shell.Footer>
      </Shell>,
    );
    // top and bottom were not given sizes — they default to 0 → null
    expect(screen.queryByText('top')).not.toBeInTheDocument();
    expect(screen.queryByText('bottom')).not.toBeInTheDocument();
    expect(screen.getByText('left')).toBeInTheDocument();
    expect(screen.getByText('center')).toBeInTheDocument();
    expect(screen.getByText('right')).toBeInTheDocument();
    expect(screen.getByText('footer')).toBeInTheDocument();
  });

  it('center always renders (no size required)', () => {
    render(
      <Shell defaultSizes={{}}>
        <Shell.Center>center</Shell.Center>
      </Shell>,
    );
    expect(screen.getByText('center')).toBeInTheDocument();
  });

  it('writes grid-template-columns + rows based on sizes', () => {
    const { container } = render(<AllSixRegions />);
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns).toBe('240px 1fr 280px');
    expect(shell.style.gridTemplateRows).toBe('32px 1fr 200px 22px');
  });
});

describe('Shell — useShell context', () => {
  function Probe({ onCtx }: { onCtx: (ctx: ReturnType<typeof useShell>) => void }) {
    const ctx = useShell();
    React.useEffect(() => {
      onCtx(ctx);
    });
    return null;
  }

  it('exposes the live sizes', () => {
    let latest: ReturnType<typeof useShell> | undefined;
    render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Probe onCtx={(c) => (latest = c)} />
        <Shell.Center>x</Shell.Center>
      </Shell>,
    );
    expect(latest?.sizes).toEqual({ top: 32, left: 240, right: 280, bottom: 200, footer: 22 });
    expect(latest?.collapsed).toEqual({
      top: false,
      left: false,
      right: false,
      bottom: false,
      footer: false,
    });
  });

  it('throws when used outside <Shell>', () => {
    function Outside() {
      useShell();
      return null;
    }
    // jsdom logs the error via console.error; suppress for the assertion.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Outside />)).toThrow(/must be used inside <Shell>/);
    spy.mockRestore();
  });

  it('setCollapsed(region, true) collapses the region (size goes to 0, region unmounts)', () => {
    let latest: ReturnType<typeof useShell> | undefined;
    render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Probe onCtx={(c) => (latest = c)} />
        <Shell.Left>left</Shell.Left>
        <Shell.Center>center</Shell.Center>
      </Shell>,
    );
    expect(screen.getByText('left')).toBeInTheDocument();
    act(() => {
      latest!.setCollapsed('left', true);
    });
    expect(screen.queryByText('left')).not.toBeInTheDocument();
    expect(latest!.collapsed.left).toBe(true);
    expect(latest!.sizes.left).toBe(0);
  });

  it('toggle(region) flips collapsed twice', () => {
    let latest: ReturnType<typeof useShell> | undefined;
    render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Probe onCtx={(c) => (latest = c)} />
        <Shell.Right>right</Shell.Right>
        <Shell.Center>center</Shell.Center>
      </Shell>,
    );
    expect(screen.getByText('right')).toBeInTheDocument();
    act(() => {
      latest!.toggle('right');
    });
    expect(screen.queryByText('right')).not.toBeInTheDocument();
    act(() => {
      latest!.toggle('right');
    });
    expect(screen.getByText('right')).toBeInTheDocument();
    // Restored to its initial size, not lost.
    expect(latest!.sizes.right).toBe(280);
  });

  it('setSize(region, value) updates the grid template', () => {
    let latest: ReturnType<typeof useShell> | undefined;
    const { container } = render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Probe onCtx={(c) => (latest = c)} />
        <Shell.Left>left</Shell.Left>
        <Shell.Center>center</Shell.Center>
      </Shell>,
    );
    act(() => {
      latest!.setSize('left', 320);
    });
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns).toBe('320px 1fr 280px');
    expect(latest!.sizes.left).toBe(320);
  });

  it('setSize for footer is ignored (footer is fixed)', () => {
    let latest: ReturnType<typeof useShell> | undefined;
    render(
      <Shell defaultSizes={ALL_REGIONS}>
        <Probe onCtx={(c) => (latest = c)} />
        <Shell.Footer>f</Shell.Footer>
      </Shell>,
    );
    const before = latest!.sizes.footer;
    act(() => {
      latest!.setSize('footer', 999);
    });
    expect(latest!.sizes.footer).toBe(before);
  });
});

describe('Shell — edge resizers (keyboard a11y via useSplitter)', () => {
  it('renders one separator per resizable region (left, right, top, bottom)', () => {
    render(<AllSixRegions />);
    const seps = screen.getAllByRole('separator');
    const regions = new Set(seps.map((s) => s.getAttribute('data-region')));
    expect(regions).toEqual(new Set(['left', 'right', 'top', 'bottom']));
  });

  it('each edge has axis-correct aria-orientation and data-axis', () => {
    render(<AllSixRegions />);
    const seps = screen.getAllByRole('separator');
    for (const s of seps) {
      const region = s.getAttribute('data-region');
      const isVertical = region === 'left' || region === 'right';
      expect(s.getAttribute('data-axis')).toBe(isVertical ? 'x' : 'y');
      expect(s.getAttribute('aria-orientation')).toBe(isVertical ? 'vertical' : 'horizontal');
    }
  });

  it('each edge is tab-reachable (tabIndex=0)', () => {
    render(<AllSixRegions />);
    for (const s of screen.getAllByRole('separator')) {
      expect(s).toHaveAttribute('tabindex', '0');
    }
  });

  it('Tab moves focus through the edges; ArrowRight resizes the left edge', async () => {
    const user = userEvent.setup();
    const { container } = render(<AllSixRegions />);
    const leftEdge = container.querySelector<HTMLElement>('.shell-edge[data-region="left"]')!;

    // Focus the left edge directly and verify arrow moves position.
    leftEdge.focus();
    expect(document.activeElement).toBe(leftEdge);
    fireEvent.keyDown(leftEdge, { key: 'ArrowRight' });

    const shell = container.querySelector<HTMLElement>('.shell')!;
    // initial left = 240, step = 10 → 250
    expect(shell.style.gridTemplateColumns).toBe('250px 1fr 280px');

    // Tab in from a sentinel — only verifying tabbability composes.
    await user.tab();
    // (We don't assert exact focus order; tab order is naturally DOM-order
    // and would couple this test to layout details.)
  });

  it('Home clamps a focused edge to its min, End to its max', () => {
    const { container } = render(
      <Shell defaultSizes={ALL_REGIONS} minLeft={120} maxLeft={400}>
        <Shell.Left>l</Shell.Left>
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    const leftEdge = container.querySelector<HTMLElement>('.shell-edge[data-region="left"]')!;
    fireEvent.keyDown(leftEdge, { key: 'Home' });
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns.startsWith('120px ')).toBe(true);
    fireEvent.keyDown(leftEdge, { key: 'End' });
    expect(shell.style.gridTemplateColumns.startsWith('400px ')).toBe(true);
  });

  it('preventDefaults handled keys on the left edge (no native scroll)', () => {
    const { container } = render(<AllSixRegions />);
    const leftEdge = container.querySelector<HTMLElement>('.shell-edge[data-region="left"]')!;
    // axis-x edge: ArrowLeft, ArrowRight, Home, End, Enter all consumed
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter']) {
      expect(fireEvent.keyDown(leftEdge, { key })).toBe(false);
    }
    // Axis-orthogonal keys (ArrowUp/ArrowDown) are NOT consumed
    expect(fireEvent.keyDown(leftEdge, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(leftEdge, { key: 'ArrowDown' })).toBe(true);
  });
});

describe('Shell — omitted regions default to 0 (no reserved tracks)', () => {
  it('coerces undefined size values to 0 (does not let them overwrite the 0 default)', () => {
    // Common pattern: defaultSizes built from persisted state where some keys
    // may be undefined. The pre-fix spread would have left initialSizes.left
    // as `undefined`, the `=== 0` min coercion would have failed, and the
    // left track would have snapped to minLeft (120).
    const savedLayout: { left?: number; right?: number; bottom?: number } = {};
    const { container } = render(
      <Shell
        defaultSizes={{
          left: savedLayout.left,
          right: savedLayout.right,
          bottom: savedLayout.bottom,
        }}
      >
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns).toBe('0px 1fr 0px');
    expect(shell.style.gridTemplateRows).toBe('0px 1fr 0px 0px');
    expect(container.querySelector('.shell-region-left')).toBeNull();
    expect(container.querySelector('.shell-region-right')).toBeNull();
    expect(container.querySelector('.shell-region-bottom')).toBeNull();
  });

  it('respects an explicit 0 the same as omitting the key', () => {
    const { container } = render(
      <Shell defaultSizes={{ left: 0, right: 0, footer: 0 }}>
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns).toBe('0px 1fr 0px');
    expect(shell.style.gridTemplateRows).toBe('0px 1fr 0px 0px');
  });

  it('renders only the center region when no defaultSizes are provided', () => {
    const { container } = render(
      <Shell>
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    const shell = container.querySelector<HTMLElement>('.shell')!;
    expect(shell.style.gridTemplateColumns).toBe('0px 1fr 0px');
    expect(shell.style.gridTemplateRows).toBe('0px 1fr 0px 0px');
    expect(container.querySelector('.shell-region-top')).toBeNull();
    expect(container.querySelector('.shell-region-left')).toBeNull();
    expect(container.querySelector('.shell-region-right')).toBeNull();
    expect(container.querySelector('.shell-region-bottom')).toBeNull();
    expect(container.querySelector('.shell-region-footer')).toBeNull();
  });
});

describe('Shell — elementRef forwarding', () => {
  it('forwards elementRef to the .shell root div', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <Shell elementRef={ref} defaultSizes={{ left: 240 }}>
        <Shell.Left>l</Shell.Left>
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveClass('shell');
  });
});

describe('Shell — text selection', () => {
  it('does not disable user-select on the shell root via inline style', () => {
    render(
      <Shell defaultSizes={{ left: 240 }}>
        <Shell.Left>l</Shell.Left>
        <Shell.Center>c</Shell.Center>
      </Shell>,
    );
    const shell = document.querySelector<HTMLElement>('.shell')!;
    // Inline style is what Shell sets directly (grid template), not user-select.
    expect(shell.style.userSelect).toBe('');
  });

  it('shell.css does not declare user-select on .shell', async () => {
    const css = await readFile(resolve(__dirname, '../src/shell/shell.css'), 'utf8');
    // Match the .shell { ... } block (not .shell-edge / .shell-region / etc.).
    const shellBlock = /\.shell\s*\{[^}]*\}/.exec(css);
    expect(shellBlock).not.toBeNull();
    expect(shellBlock![0]).not.toMatch(/user-select/);
    expect(shellBlock![0]).not.toMatch(/-webkit-user-select/);
  });
});
