import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSplitter } from '@/internal/use-splitter';

describe('useSplitter — controlled mode', () => {
  it('reports the controlled position regardless of internal state', () => {
    const { result, rerender } = renderHook(
      ({ position }) => useSplitter({ axis: 'x', position, onPositionChange: () => {} }),
      { initialProps: { position: 100 } },
    );
    expect(result.current.position).toBe(100);
    rerender({ position: 250 });
    expect(result.current.position).toBe(250);
  });

  it('setPosition emits onPositionChange in controlled mode without touching internal state', () => {
    const onPositionChange = vi.fn<(n: number) => void>();
    const { result } = renderHook(() =>
      useSplitter({ axis: 'x', position: 100, onPositionChange }),
    );
    act(() => {
      result.current.setPosition(200);
    });
    expect(onPositionChange).toHaveBeenCalledWith(200);
    expect(result.current.position).toBe(100); // controlled value unchanged
  });

  it('setPosition is a no-op when next === controlled value', () => {
    const onPositionChange = vi.fn();
    const { result } = renderHook(() =>
      useSplitter({ axis: 'x', position: 100, onPositionChange }),
    );
    act(() => {
      result.current.setPosition(100);
    });
    expect(onPositionChange).not.toHaveBeenCalled();
  });
});

describe('useSplitter — uncontrolled mode', () => {
  it('reports react-resizable-layout state when position prop is omitted', () => {
    const { result } = renderHook(() => useSplitter({ axis: 'x', initial: 240 }));
    expect(result.current.position).toBe(240);
  });

  it('onPositionChange fires when setPosition runs (uncontrolled)', () => {
    const onPositionChange = vi.fn<(n: number) => void>();
    const { result } = renderHook(() =>
      useSplitter({ axis: 'x', initial: 100, onPositionChange }),
    );
    act(() => {
      result.current.setPosition(180);
    });
    expect(onPositionChange).toHaveBeenLastCalledWith(180);
    expect(result.current.position).toBe(180);
  });

  it('does not emit onPositionChange on mount', () => {
    const onPositionChange = vi.fn();
    renderHook(() =>
      useSplitter({ axis: 'x', initial: 100, onPositionChange }),
    );
    expect(onPositionChange).not.toHaveBeenCalled();
  });
});
