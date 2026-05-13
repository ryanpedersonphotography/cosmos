import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Splitter, SplitterHandle } from '@/splitter';

describe('Splitter — component', () => {
  it('renders a separator role', () => {
    render(<Splitter axis="x" initial={200} aria-label="Resize sidebar" />);
    expect(screen.getByRole('separator', { name: /resize sidebar/i })).toBeInTheDocument();
  });

  it('does not fire onChange on mount, but fires on a real keyboard interaction', () => {
    const onChange = vi.fn();
    render(
      <Splitter axis="x" initial={200} min={0} max={1000} onChange={onChange} aria-label="x" />,
    );
    // onChange must NOT fire on mount (the initial position is what the
    // consumer already passed in).
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(210);
  });

  it('applies data-axis for cursor + ARIA styling', () => {
    render(<Splitter axis="y" initial={100} aria-label="y" />);
    expect(screen.getByRole('separator')).toHaveAttribute('data-axis', 'y');
  });

  it('clamps at min and max via Home/End', () => {
    const onChange = vi.fn();
    render(
      <Splitter
        axis="x"
        initial={250}
        min={120}
        max={480}
        onChange={onChange}
        aria-label="x"
      />,
    );
    const handle = screen.getByRole('separator');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(120);
    fireEvent.keyDown(handle, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(480);
  });
});

describe('Splitter — keyboard focusability (fix #2)', () => {
  it('is reachable via Tab and responds to Arrow / Home / End once focused', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        {/* Sentinel element ahead of the splitter so Tab has somewhere to start. */}
        <button type="button">before</button>
        <Splitter
          axis="x"
          initial={200}
          min={100}
          max={400}
          step={10}
          onChange={onChange}
          aria-label="x"
        />
      </>,
    );

    const handle = screen.getByRole('separator');
    expect(handle).toHaveAttribute('tabindex', '0');

    // Tab from the button into the separator handle.
    await user.tab(); // focuses the button
    await user.tab(); // focuses the splitter handle
    expect(document.activeElement).toBe(handle);

    // ArrowRight should move position by step (10) -> 210.
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(210);

    // Home clamps to min.
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(100);

    // End jumps to max.
    fireEvent.keyDown(handle, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(400);
  });

  it('uses tabIndex=-1 when disabled (out of the tab order)', () => {
    render(<Splitter axis="x" initial={200} disabled aria-label="x" />);
    const handle = screen.getByRole('separator');
    expect(handle).toHaveAttribute('tabindex', '-1');
  });

  it('honors an explicit consumer-supplied tabIndex override', () => {
    render(<Splitter axis="x" initial={200} tabIndex={-1} aria-label="x" />);
    expect(screen.getByRole('separator')).toHaveAttribute('tabindex', '-1');
  });
});

describe('Splitter — onChange stability (fix #3)', () => {
  it('does not emit on mount under React.StrictMode, but does emit on a real key event', () => {
    const onChange = vi.fn();
    render(
      <React.StrictMode>
        <Splitter
          axis="x"
          initial={200}
          min={0}
          max={1000}
          onChange={onChange}
          aria-label="x"
        />
      </React.StrictMode>,
    );

    // StrictMode mounts the component, runs effects, unmounts, then mounts
    // again. A naive `useEffect(() => onChange(position), [position])` would
    // fire here. Our fix must skip mount emission entirely.
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(210);
  });

  it('does not re-emit when only the onChange callback identity changes', () => {
    const first = vi.fn();
    const second = vi.fn();

    function Host({ cb }: { cb: (p: number) => void }) {
      return (
        <Splitter
          axis="x"
          initial={200}
          min={0}
          max={1000}
          onChange={cb}
          aria-label="x"
        />
      );
    }

    const { rerender } = render(<Host cb={first} />);

    // No emission on mount.
    expect(first).not.toHaveBeenCalled();

    // Re-render with a brand new callback identity. The previous
    // implementation depended on [position, onChange] so it would have
    // re-emitted here even though `position` is unchanged.
    rerender(<Host cb={second} />);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();

    // A real interaction should fire the most recent callback exactly once.
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenLastCalledWith(210);
  });
});

describe('SplitterHandle — bare slot', () => {
  it('forwards refs', () => {
    let captured: HTMLDivElement | null = null;
    render(
      <SplitterHandle
        axis="x"
        ref={(el) => {
          captured = el;
        }}
      />,
    );
    expect(captured).toBeInstanceOf(HTMLDivElement);
  });

  it('shows data-dragging when isDragging is true', () => {
    render(<SplitterHandle axis="x" isDragging data-testid="h" />);
    expect(screen.getByTestId('h')).toHaveAttribute('data-dragging', 'true');
  });

  it('omits data-dragging when isDragging is false / undefined', () => {
    render(<SplitterHandle axis="x" data-testid="h" />);
    expect(screen.getByTestId('h')).not.toHaveAttribute('data-dragging');
  });

  it('defaults to tabIndex=0 when interactive', () => {
    render(<SplitterHandle axis="x" data-testid="h" />);
    expect(screen.getByTestId('h')).toHaveAttribute('tabindex', '0');
  });

  it('uses tabIndex=-1 when aria-disabled="true" is spread in', () => {
    render(<SplitterHandle axis="x" data-testid="h" aria-disabled="true" />);
    expect(screen.getByTestId('h')).toHaveAttribute('tabindex', '-1');
  });

  it('lets a consumer override tabIndex explicitly', () => {
    render(<SplitterHandle axis="x" data-testid="h" tabIndex={2} />);
    expect(screen.getByTestId('h')).toHaveAttribute('tabindex', '2');
  });
});
