import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Splitter, SplitterHandle } from '@/splitter';

describe('Splitter — component', () => {
  it('renders a separator role', () => {
    render(<Splitter axis="x" initial={200} aria-label="Resize sidebar" />);
    expect(screen.getByRole('separator', { name: /resize sidebar/i })).toBeInTheDocument();
  });

  it('reports position changes via onChange', () => {
    const onChange = vi.fn();
    render(
      <Splitter axis="x" initial={200} min={0} max={1000} onChange={onChange} aria-label="x" />,
    );
    // onChange fires once on mount with the initial value
    expect(onChange).toHaveBeenLastCalledWith(200);

    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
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
});
