import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';

import { Toaster, useToast } from '@/toast';
import { __resetForTesting } from '@/toast/toast-context';

/**
 * `useToast` — push / dismiss / clear / queue cap / auto-dismiss.
 *
 * Backing store is a module singleton; `__resetForTesting()` clears
 * queue + listener set + cap + id counter between tests so push order
 * + warn diagnostics stay deterministic.
 */

beforeEach(() => {
  __resetForTesting();
});

afterEach(() => {
  __resetForTesting();
  vi.useRealTimers();
});

describe('useToast — push / dismiss / clear', () => {
  it('push returns an id and adds the toast to the queue', () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.toasts).toEqual([]);

    let id = '';
    act(() => {
      id = result.current.push({ title: 'Saved' });
    });

    expect(typeof id).toBe('string');
    expect(id).not.toBe('');
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]?.id).toBe(id);
    expect(result.current.toasts[0]?.title).toBe('Saved');
  });

  it('dismiss removes the matching toast by id (no-op when id unknown)', () => {
    const { result } = renderHook(() => useToast());
    let id = '';
    act(() => {
      id = result.current.push({ title: 'a' });
      result.current.push({ title: 'b' });
    });
    expect(result.current.toasts.map((t) => t.title)).toEqual(['a', 'b']);

    act(() => {
      result.current.dismiss(id);
    });
    expect(result.current.toasts.map((t) => t.title)).toEqual(['b']);

    // No-op for unknown id — queue and identity preserved.
    const before = result.current.toasts;
    act(() => {
      result.current.dismiss('does-not-exist');
    });
    expect(result.current.toasts).toBe(before);
  });

  it('clear empties the queue', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.push({ title: 'a' });
      result.current.push({ title: 'b' });
      result.current.push({ title: 'c' });
    });
    expect(result.current.toasts).toHaveLength(3);

    act(() => {
      result.current.clear();
    });
    expect(result.current.toasts).toEqual([]);
  });

  it('consumer-supplied ids are preserved (dedup-friendly)', () => {
    const { result } = renderHook(() => useToast());
    let id = '';
    act(() => {
      id = result.current.push({ id: 'sticky-error', title: 'Boom' });
    });
    expect(id).toBe('sticky-error');
    expect(result.current.toasts[0]?.id).toBe('sticky-error');
  });

  it('push / dismiss / clear identities are stable across renders', () => {
    const { result, rerender } = renderHook(() => useToast());
    const firstPush = result.current.push;
    const firstDismiss = result.current.dismiss;
    const firstClear = result.current.clear;
    act(() => {
      result.current.push({ title: 'noise' });
    });
    rerender();
    expect(result.current.push).toBe(firstPush);
    expect(result.current.dismiss).toBe(firstDismiss);
    expect(result.current.clear).toBe(firstClear);
  });
});

describe('useToast — queue cap (FIFO overflow)', () => {
  it('drops the oldest toast and emits a dev warn when pushing past the cap', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { result } = renderHook(() => useToast());

    // Default stack-max is 3 in test (jsdom can't resolve var()).
    act(() => {
      result.current.push({ title: 'a' });
      result.current.push({ title: 'b' });
      result.current.push({ title: 'c' });
    });
    expect(result.current.toasts.map((t) => t.title)).toEqual(['a', 'b', 'c']);
    expect(warnSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.push({ title: 'd' });
    });

    // 'a' is dropped; FIFO order preserved for survivors.
    expect(result.current.toasts.map((t) => t.title)).toEqual(['b', 'c', 'd']);
    // Verbatim dev-warn format per spec.
    expect(warnSpy).toHaveBeenCalledWith(
      '[shell-system] useToast: queue overflow at 4 — oldest dropped',
    );

    warnSpy.mockRestore();
  });
});

describe('useToast — auto-dismiss', () => {
  it('auto-dismisses after durationMs', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast());
    const { unmount } = render(<Toaster />);

    act(() => {
      result.current.push({ title: 'x', durationMs: 4000 });
    });
    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toasts).toHaveLength(0);

    unmount();
  });

  it('durationMs: Infinity disables auto-dismiss', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast());
    const { unmount } = render(<Toaster />);

    act(() => {
      result.current.push({ title: 'sticky', durationMs: Number.POSITIVE_INFINITY });
    });
    expect(result.current.toasts).toHaveLength(1);

    // Advance well past any plausible default.
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.toasts).toHaveLength(1);

    unmount();
  });

  it('default durationMs (no override) uses the 5000 ms baseline', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast());
    const { unmount } = render(<Toaster />);

    act(() => {
      result.current.push({ title: 'default-timing' });
    });
    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toasts).toHaveLength(0);

    unmount();
  });
});
