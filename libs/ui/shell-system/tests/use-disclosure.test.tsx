import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import * as React from 'react';

import { useDisclosure } from '@/disclosure';
import type { UseDisclosureOptions, UseDisclosureResult } from '@/disclosure';

/**
 * Probe component that exposes the latest `useDisclosure` result and the
 * identity-tracked references the test cares about. The captured result is
 * mutated on each render via a ref so tests can read it without re-rendering.
 */
function Probe({
  options,
  onResult,
}: {
  options?: UseDisclosureOptions;
  onResult?: (result: UseDisclosureResult) => void;
}) {
  const result = useDisclosure(options);
  React.useEffect(() => {
    onResult?.(result);
  });
  const triggerProps = result.getTriggerProps();
  const contentProps = result.getContentProps();
  return (
    <>
      <button data-testid="trigger" {...triggerProps}>
        Toggle
      </button>
      <div data-testid="content" {...contentProps}>
        body
      </div>
    </>
  );
}

describe('useDisclosure — controlled mode', () => {
  it('reflects controlled `open` over internal state and never writes when controlled', () => {
    const onOpenChange = vi.fn();
    const { getByTestId, rerender } = render(<Probe options={{ open: false, onOpenChange }} />);
    const trigger = getByTestId('trigger');
    const content = getByTestId('content');

    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(content.hasAttribute('hidden')).toBe(true);
    expect(content.getAttribute('aria-hidden')).toBe('true');

    // Click while controlled-closed — onOpenChange fires with the requested
    // next value (true), but the DOM stays closed until the consumer
    // re-renders with `open: true`.
    act(() => {
      fireEvent.click(trigger);
    });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(content.hasAttribute('hidden')).toBe(true);

    // Consumer commits the next controlled value.
    rerender(<Probe options={{ open: true, onOpenChange }} />);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(content.hasAttribute('hidden')).toBe(false);
    expect(content.getAttribute('aria-hidden')).toBe('false');

    // Re-render back to closed.
    rerender(<Probe options={{ open: false, onOpenChange }} />);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(content.hasAttribute('hidden')).toBe(true);
  });

  it('fires onOpenChange on show / hide / toggle even when controlled', () => {
    const onOpenChange = vi.fn();
    let captured: UseDisclosureResult | undefined;
    render(
      <Probe
        options={{ open: false, onOpenChange }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    if (!captured) throw new Error('captured undefined');

    act(() => {
      captured!.show();
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    act(() => {
      captured!.hide();
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    act(() => {
      captured!.toggle();
    });
    // Controlled `open` is `false`, so toggle requests `true`.
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(onOpenChange).toHaveBeenCalledTimes(3);
  });
});

describe('useDisclosure — uncontrolled mode', () => {
  it('initializes from defaultOpen and toggles internal state', () => {
    const onOpenChange = vi.fn();
    const { getByTestId } = render(<Probe options={{ defaultOpen: true, onOpenChange }} />);
    const trigger = getByTestId('trigger');
    const content = getByTestId('content');

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(content.hasAttribute('hidden')).toBe(false);

    act(() => {
      fireEvent.click(trigger);
    });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(content.hasAttribute('hidden')).toBe(true);

    act(() => {
      fireEvent.click(trigger);
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(content.hasAttribute('hidden')).toBe(false);
  });

  it('defaults defaultOpen to false', () => {
    const { getByTestId } = render(<Probe />);
    expect(getByTestId('trigger').getAttribute('aria-expanded')).toBe('false');
    expect(getByTestId('content').hasAttribute('hidden')).toBe(true);
  });

  it('show / hide / toggle imperatives drive internal state', () => {
    let captured: UseDisclosureResult | undefined;
    const { getByTestId } = render(
      <Probe
        options={{ defaultOpen: false }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    if (!captured) throw new Error('captured undefined');

    act(() => {
      captured!.show();
    });
    expect(getByTestId('trigger').getAttribute('aria-expanded')).toBe('true');

    act(() => {
      captured!.hide();
    });
    expect(getByTestId('trigger').getAttribute('aria-expanded')).toBe('false');

    act(() => {
      captured!.toggle();
    });
    expect(getByTestId('trigger').getAttribute('aria-expanded')).toBe('true');

    act(() => {
      captured!.toggle();
    });
    expect(getByTestId('trigger').getAttribute('aria-expanded')).toBe('false');
  });
});

describe('useDisclosure — getTriggerProps / getContentProps wiring', () => {
  it('aria-controls on the trigger matches id on the content', () => {
    const { getByTestId } = render(<Probe options={{ defaultOpen: false }} />);
    const trigger = getByTestId('trigger');
    const content = getByTestId('content');
    const controls = trigger.getAttribute('aria-controls');
    const id = content.getAttribute('id');
    expect(controls).toBeTruthy();
    expect(id).toBeTruthy();
    expect(controls).toBe(id);
  });

  it('honors a configured `id` over the generated one', () => {
    const { getByTestId } = render(<Probe options={{ id: 'drawer-1', defaultOpen: false }} />);
    expect(getByTestId('trigger').getAttribute('aria-controls')).toBe('drawer-1');
    expect(getByTestId('content').getAttribute('id')).toBe('drawer-1');
  });

  it('trigger props produce type="button" and an onClick that toggles', () => {
    let captured: UseDisclosureResult | undefined;
    const { getByTestId } = render(
      <Probe
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    if (!captured) throw new Error('captured undefined');
    const props = captured.getTriggerProps();
    expect(props.type).toBe('button');
    expect(typeof props.onClick).toBe('function');
    // The actual rendered button reflects type='button' too.
    expect(getByTestId('trigger').getAttribute('type')).toBe('button');
  });

  it('content props expose hidden and aria-hidden in lockstep with open', () => {
    const { getByTestId, rerender } = render(<Probe options={{ open: false }} />);
    const content = getByTestId('content');
    expect(content.hasAttribute('hidden')).toBe(true);
    expect(content.getAttribute('aria-hidden')).toBe('true');

    rerender(<Probe options={{ open: true }} />);
    expect(content.hasAttribute('hidden')).toBe(false);
    expect(content.getAttribute('aria-hidden')).toBe('false');
  });

  it('does not set a role on content (consumers add their own)', () => {
    const { getByTestId } = render(<Probe options={{ defaultOpen: true }} />);
    expect(getByTestId('content').hasAttribute('role')).toBe(false);
  });
});

describe('useDisclosure — identity stability', () => {
  it('keeps show / hide / toggle stable across renders that do not change open', () => {
    const results: UseDisclosureResult[] = [];
    function StableProbe() {
      const r = useDisclosure({ defaultOpen: false });
      results.push(r);
      return <div data-testid="x">{String(r.open)}</div>;
    }
    const { rerender } = render(<StableProbe />);
    rerender(<StableProbe />);
    rerender(<StableProbe />);
    expect(results.length).toBeGreaterThanOrEqual(3);
    const first = results[0]!;
    const third = results[2]!;
    expect(first.show).toBe(third.show);
    expect(first.hide).toBe(third.hide);
    expect(first.toggle).toBe(third.toggle);
  });

  it('keeps getTriggerProps / getContentProps identity stable while open is unchanged', () => {
    const results: UseDisclosureResult[] = [];
    function StableProbe() {
      const r = useDisclosure({ defaultOpen: false });
      results.push(r);
      return <div data-testid="x">{String(r.open)}</div>;
    }
    const { rerender } = render(<StableProbe />);
    rerender(<StableProbe />);
    const first = results[0]!;
    const second = results[results.length - 1]!;
    expect(first.getTriggerProps).toBe(second.getTriggerProps);
    expect(first.getContentProps).toBe(second.getContentProps);
  });
});
