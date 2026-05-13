import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { SplitSurface } from '@/split-surface';

describe('SplitSurface', () => {
  it('renders a Group with the configured orientation', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    const group = container.querySelector('[data-group]');
    expect(group).not.toBeNull();
    expect(group).toHaveClass('shell-split-surface');
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('vertical orientation applies data-orientation=vertical', () => {
    const { container } = render(
      <SplitSurface orientation="vertical">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelector('[data-group]')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });

  it('renders one Panel per SplitSurface.Pane child', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
        <SplitSurface.Pane id="c">C</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(3);
  });

  it('auto-injects a Separator between every pair of consecutive Panes (N-1 total)', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
        <SplitSurface.Pane id="c">C</SplitSurface.Pane>
      </SplitSurface>,
    );
    const separators = container.querySelectorAll('[data-separator]');
    expect(separators).toHaveLength(2);
    for (const sep of separators) {
      expect(sep).toHaveClass('shell-split-surface-separator');
    }
  });

  it('forwards the panel id through to the rendered data-panel attribute', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="left">L</SplitSurface.Pane>
        <SplitSurface.Pane id="right">R</SplitSurface.Pane>
      </SplitSurface>,
    );
    const panels = container.querySelectorAll('[data-panel]');
    expect(panels[0]).toHaveAttribute('id', 'left');
    expect(panels[1]).toHaveAttribute('id', 'right');
  });

  it('SplitSurface.Pane content + shell class survives to the rendered tree', () => {
    const { container, getByText } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="only">hello pane</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(getByText('hello pane')).toBeInTheDocument();
    expect(container.querySelector('.shell-split-surface-pane')).not.toBeNull();
  });

  it('ignores non-Pane children (no spurious separator)', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        {null}
        {false}
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(1);
  });

  it('a single Pane produces zero separators', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="only">only</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(0);
  });

  it('flattens Fragment-wrapped Panes (one-level)', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <>
          <SplitSurface.Pane id="a">A</SplitSurface.Pane>
          <SplitSurface.Pane id="b">B</SplitSurface.Pane>
        </>
        <SplitSurface.Pane id="c">C</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(2);
  });

  it('flattens nested Fragments', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <>
          <>
            <SplitSurface.Pane id="a">A</SplitSurface.Pane>
          </>
          <SplitSurface.Pane id="b">B</SplitSurface.Pane>
        </>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(1);
  });

  it('handles conditional fragment children (flag-driven)', () => {
    function Host({ flag }: { flag: boolean }) {
      return (
        <SplitSurface orientation="horizontal">
          {flag && (
            <>
              <SplitSurface.Pane id="sidebar-a">SA</SplitSurface.Pane>
              <SplitSurface.Pane id="sidebar-b">SB</SplitSurface.Pane>
            </>
          )}
          <SplitSurface.Pane id="main">M</SplitSurface.Pane>
        </SplitSurface>
      );
    }
    const { container, rerender } = render(<Host flag={true} />);
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(2);
    rerender(<Host flag={false} />);
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(0);
  });

  it('throws on non-Pane non-Fragment children in development', () => {
    // The dev-only assertion. vitest defaults NODE_ENV to "test"; the production check
    // is `=== 'production'`, so dev path fires here.
    // Silence the React console.error that accompanies a thrown render.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <SplitSurface orientation="horizontal">
          <div>not a pane</div>
          <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        </SplitSurface>,
      ),
    ).toThrow(/SplitSurface.*only accepts.*Pane/i);
    spy.mockRestore();
  });

  it('still ignores null/false children (regression: keep existing behavior)', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal">
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        {null}
        {false}
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelectorAll('[data-panel]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-separator]')).toHaveLength(1);
  });
});
