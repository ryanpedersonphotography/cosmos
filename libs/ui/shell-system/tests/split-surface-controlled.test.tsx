import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { SplitSurface } from '@/split-surface';

describe('SplitSurface — controlled-seed layout', () => {
  it('routes `layout` to the underlying defaultLayout when provided', () => {
    const { container } = render(
      <SplitSurface orientation="horizontal" layout={{ a: 30, b: 70 }}>
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    // Verifies render does not throw; settle-time deltas live in browser/E2E
    // since react-resizable-panels measures the DOM for the actual layout
    // values, which jsdom does not provide.
    expect(container.querySelector('[data-group]')).not.toBeNull();
  });

  it('falls back to defaultLayout when `layout` is omitted', () => {
    const { container } = render(
      <SplitSurface
        orientation="horizontal"
        defaultLayout={{ a: 25, b: 75 }}
      >
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelector('[data-group]')).not.toBeNull();
  });

  it('exposes onLayoutChange as the settle-time alias (compiles + types)', () => {
    // Smoke-types — runtime settle fires from the underlying library; we
    // only verify the alias is wired into the prop surface without crashing.
    const onLayoutChange = vi.fn();
    const onLayoutChanged = vi.fn();
    const { container } = render(
      <SplitSurface
        orientation="horizontal"
        onLayoutChange={onLayoutChange}
        onLayoutChanged={onLayoutChanged}
      >
        <SplitSurface.Pane id="a">A</SplitSurface.Pane>
        <SplitSurface.Pane id="b">B</SplitSurface.Pane>
      </SplitSurface>,
    );
    expect(container.querySelector('[data-group]')).not.toBeNull();
  });
});
