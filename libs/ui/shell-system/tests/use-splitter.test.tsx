import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useSplitter, type UseSplitterOptions } from '@/splitter/use-splitter';

function HookHarness(options: UseSplitterOptions) {
  const { position, separatorProps } = useSplitter(options);
  return (
    <div>
      <span data-testid="pos">{position}</span>
      <div data-testid="handle" tabIndex={0} {...separatorProps} />
    </div>
  );
}

function getPos() {
  return Number(screen.getByTestId('pos').textContent);
}

function press(key: string, opts: { shiftKey?: boolean } = {}) {
  fireEvent.keyDown(screen.getByTestId('handle'), { key, ...opts });
}

describe('useSplitter — axis + ARIA wiring', () => {
  it('sets aria-orientation=vertical for axis "x"', () => {
    render(<HookHarness axis="x" initial={100} />);
    const handle = screen.getByTestId('handle');
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('sets aria-orientation=horizontal for axis "y"', () => {
    render(<HookHarness axis="y" initial={100} />);
    expect(screen.getByTestId('handle')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('exposes aria-valuenow / aria-valuemin / aria-valuemax', () => {
    render(<HookHarness axis="x" initial={150} min={50} max={300} />);
    const handle = screen.getByTestId('handle');
    expect(handle).toHaveAttribute('aria-valuenow', '150');
    expect(handle).toHaveAttribute('aria-valuemin', '50');
    expect(handle).toHaveAttribute('aria-valuemax', '300');
  });

  it('marks aria-disabled when disabled', () => {
    render(<HookHarness axis="x" initial={100} disabled />);
    expect(screen.getByTestId('handle')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('useSplitter — initial-value clamping', () => {
  it('clamps initial below min up to min', () => {
    render(<HookHarness axis="x" initial={10} min={100} max={500} />);
    expect(getPos()).toBe(100);
  });

  it('clamps initial above max down to max', () => {
    render(<HookHarness axis="x" initial={9999} min={100} max={500} />);
    expect(getPos()).toBe(500);
  });

  it('uses initial when it falls inside the range', () => {
    render(<HookHarness axis="x" initial={240} min={100} max={500} />);
    expect(getPos()).toBe(240);
  });
});

describe('useSplitter — keyboard arrow navigation', () => {
  it('moves position right by default step (10) on ArrowRight (axis x)', () => {
    render(<HookHarness axis="x" initial={100} min={0} max={1000} />);
    press('ArrowRight');
    expect(getPos()).toBe(110);
  });

  it('moves position left by default step (10) on ArrowLeft (axis x)', () => {
    render(<HookHarness axis="x" initial={100} min={0} max={1000} />);
    press('ArrowLeft');
    expect(getPos()).toBe(90);
  });

  it('moves position down by default step (10) on ArrowDown (axis y)', () => {
    render(<HookHarness axis="y" initial={100} min={0} max={1000} />);
    press('ArrowDown');
    expect(getPos()).toBe(110);
  });

  it('moves position up by default step (10) on ArrowUp (axis y)', () => {
    render(<HookHarness axis="y" initial={100} min={0} max={1000} />);
    press('ArrowUp');
    expect(getPos()).toBe(90);
  });

  it('honors custom step', () => {
    render(<HookHarness axis="x" initial={100} min={0} max={1000} step={25} />);
    press('ArrowRight');
    expect(getPos()).toBe(125);
  });

  it('uses shiftStep when Shift is held', () => {
    render(
      <HookHarness axis="x" initial={100} min={0} max={1000} step={10} shiftStep={100} />,
    );
    press('ArrowRight', { shiftKey: true });
    expect(getPos()).toBe(200);
  });

  it('ignores axis-incorrect arrow keys (ArrowUp on axis x)', () => {
    render(<HookHarness axis="x" initial={100} min={0} max={1000} />);
    press('ArrowUp');
    expect(getPos()).toBe(100);
  });
});

describe('useSplitter — min/max clamping during keyboard nav', () => {
  it('clamps at min when stepping past it', () => {
    render(<HookHarness axis="x" initial={105} min={100} max={500} step={50} />);
    press('ArrowLeft');
    expect(getPos()).toBe(100);
  });

  it('clamps at max when stepping past it', () => {
    render(<HookHarness axis="x" initial={490} min={100} max={500} step={50} />);
    press('ArrowRight');
    expect(getPos()).toBe(500);
  });
});

describe('useSplitter — reverse', () => {
  it('flips arrow direction when reverse is true (axis x)', () => {
    render(<HookHarness axis="x" initial={200} min={0} max={500} reverse step={10} />);
    press('ArrowRight');
    expect(getPos()).toBe(190);
    press('ArrowLeft');
    expect(getPos()).toBe(200);
  });
});

describe('useSplitter — Home / End', () => {
  it('jumps to min on Home', () => {
    render(<HookHarness axis="x" initial={240} min={120} max={480} />);
    press('Home');
    expect(getPos()).toBe(120);
  });

  it('jumps to max on End when max is finite', () => {
    render(<HookHarness axis="x" initial={240} min={120} max={480} />);
    press('End');
    expect(getPos()).toBe(480);
  });

  it('does not jump on End when max is unbounded', () => {
    render(<HookHarness axis="x" initial={240} min={0} />);
    press('End');
    expect(getPos()).toBe(240);
  });
});

describe('useSplitter — Enter resets to initial', () => {
  it('resets to the original initial value on Enter', () => {
    render(<HookHarness axis="x" initial={240} min={0} max={1000} />);
    press('ArrowRight');
    press('ArrowRight');
    expect(getPos()).toBe(260);
    press('Enter');
    expect(getPos()).toBe(240);
  });
});

describe('useSplitter — disabled keyboard handling (fix #4)', () => {
  it('Home does not change position when disabled', () => {
    render(<HookHarness axis="x" initial={240} min={120} max={480} disabled />);
    press('Home');
    expect(getPos()).toBe(240);
  });

  it('End does not change position when disabled', () => {
    render(<HookHarness axis="x" initial={240} min={120} max={480} disabled />);
    press('End');
    expect(getPos()).toBe(240);
  });

  it('arrow keys do not change position when disabled', () => {
    // react-resizable-layout already respects `disabled` for arrow keys —
    // this guards against regressions if our wrapper ever starts forwarding
    // events on a disabled splitter.
    render(<HookHarness axis="x" initial={240} min={120} max={480} disabled />);
    press('ArrowRight');
    expect(getPos()).toBe(240);
    press('ArrowLeft');
    expect(getPos()).toBe(240);
  });
});
