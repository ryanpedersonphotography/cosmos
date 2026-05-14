import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { Slot } from '@/internal/slot';

describe('Slot', () => {
  it('clones the single child element and merges classNames space-joined', () => {
    const { getByTestId } = render(
      <Slot className="slot-cls">
        <a data-testid="a" className="child-cls" href="/x">
          link
        </a>
      </Slot>,
    );
    const el = getByTestId('a');
    expect(el.tagName).toBe('A');
    expect(el).toHaveClass('child-cls');
    expect(el).toHaveClass('slot-cls');
    expect(el.getAttribute('href')).toBe('/x');
  });

  it('merges style objects with child winning on conflict', () => {
    const { getByTestId } = render(
      <Slot style={{ color: 'red', padding: '10px' }}>
        <span data-testid="s" style={{ color: 'blue' }}>
          x
        </span>
      </Slot>,
    );
    const el = getByTestId('s');
    // Child's color wins; slot's padding fills in.
    expect(el.style.color).toBe('blue');
    expect(el.style.padding).toBe('10px');
  });

  it('composes event handlers — child fires first, slot second', () => {
    const order: string[] = [];
    const { getByText } = render(
      <Slot onClick={() => order.push('slot')}>
        <button type="button" onClick={() => order.push('child')}>
          click
        </button>
      </Slot>,
    );
    fireEvent.click(getByText('click'));
    expect(order).toEqual(['child', 'slot']);
  });

  it('skips the slot handler when the child calls event.preventDefault()', () => {
    const order: string[] = [];
    const { getByText } = render(
      <Slot onClick={() => order.push('slot')}>
        <button
          type="button"
          onClick={(e) => {
            order.push('child');
            e.preventDefault();
          }}
        >
          click
        </button>
      </Slot>,
    );
    fireEvent.click(getByText('click'));
    expect(order).toEqual(['child']);
  });

  it('forwards a ref from both forwardedRef and the child element', () => {
    const slotRef = React.createRef<HTMLDivElement>();
    const childRef = React.createRef<HTMLDivElement>();
    render(
      <Slot ref={slotRef as React.Ref<HTMLElement>}>
        <div ref={childRef} data-testid="d">
          x
        </div>
      </Slot>,
    );
    expect(slotRef.current).toBeInstanceOf(HTMLDivElement);
    expect(childRef.current).toBeInstanceOf(HTMLDivElement);
    expect(slotRef.current).toBe(childRef.current);
  });

  it('propagates data-* attributes from slot to child as defaults', () => {
    const { getByTestId } = render(
      <Slot data-tone="muted" data-active="true">
        <button type="button" data-testid="b">
          x
        </button>
      </Slot>,
    );
    const el = getByTestId('b');
    expect(el.getAttribute('data-tone')).toBe('muted');
    expect(el.getAttribute('data-active')).toBe('true');
  });

  it('child data-* attribute wins over slot data-* when both supplied', () => {
    const { getByTestId } = render(
      <Slot data-active="true">
        <button type="button" data-testid="b" data-active="false">
          x
        </button>
      </Slot>,
    );
    expect(getByTestId('b').getAttribute('data-active')).toBe('false');
  });

  it('returns null and throws in dev when given more than one child', () => {
    const warnSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <Slot>
          <span>a</span>
          <span>b</span>
        </Slot>,
      ),
    ).toThrow(/exactly one React element child/);
    warnSpy.mockRestore();
  });

  it('returns null when given no children', () => {
    const { container } = render(<Slot />);
    expect(container.firstChild).toBeNull();
  });
});
