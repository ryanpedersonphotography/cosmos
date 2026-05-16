import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useLocalStorageLayout } from '@/persistence';
import type { SerializedShellLayout } from '@/types/layout';

const KEY = 'shell-system.test.layout';

describe('useLocalStorageLayout', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns fallback when key is empty', () => {
    const fallback: SerializedShellLayout = {
      shell: { sizes: { left: 200 } },
    };
    const { result } = renderHook(() => useLocalStorageLayout(KEY, fallback));
    expect(result.current[0]).toEqual(fallback);
  });

  it('hydrates from existing localStorage entry on mount', () => {
    const stored: SerializedShellLayout = { activeMode: 'focus' };
    window.localStorage.setItem(KEY, JSON.stringify(stored));
    const { result } = renderHook(() => useLocalStorageLayout(KEY));
    expect(result.current[0]).toEqual(stored);
  });

  it('writes through to localStorage on the writer call', () => {
    const { result } = renderHook(() => useLocalStorageLayout(KEY));
    act(() => {
      result.current[1]({ activeMode: 'code' });
    });
    // Post-Phase-4: writes go through useVersionedStorage and land in
    // a `{ version, data }` envelope so SerializedShellLayout carries
    // its schema version from day one. Old unversioned payloads still
    // read correctly via the passthrough migrator (see "hydrates from
    // existing localStorage entry on mount" above).
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      version: 1,
      data: { activeMode: 'code' },
    });
    expect(result.current[0]).toEqual({ activeMode: 'code' });
  });

  it('falls back gracefully when stored JSON is corrupted', () => {
    window.localStorage.setItem(KEY, '{not valid json');
    const fallback: SerializedShellLayout = { activeMode: 'fallback' };
    const { result } = renderHook(() => useLocalStorageLayout(KEY, fallback));
    expect(result.current[0]).toEqual(fallback);
  });

  it('writer accepts a (prev) => next function-updater', () => {
    const { result } = renderHook(() => useLocalStorageLayout(KEY));
    act(() => {
      result.current[1]({ activeMode: 'a' });
    });
    act(() => {
      result.current[1]((prev) => ({
        ...prev,
        shell: { sizes: { left: 200 } },
      }));
    });
    expect(result.current[0]).toEqual({
      activeMode: 'a',
      shell: { sizes: { left: 200 } },
    });
    // Persisted snapshot wraps the in-memory value in the versioned
    // envelope written by useVersionedStorage (currentVersion: 1).
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      version: 1,
      data: {
        activeMode: 'a',
        shell: { sizes: { left: 200 } },
      },
    });
  });

  it('re-reads from localStorage when the key changes between renders', () => {
    window.localStorage.setItem('k1', JSON.stringify({ activeMode: 'first' }));
    window.localStorage.setItem('k2', JSON.stringify({ activeMode: 'second' }));
    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useLocalStorageLayout(key),
      { initialProps: { key: 'k1' } },
    );
    expect(result.current[0]).toEqual({ activeMode: 'first' });
    rerender({ key: 'k2' });
    expect(result.current[0]).toEqual({ activeMode: 'second' });
  });

  it('swallows write errors (quota exceeded etc.) without throwing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useLocalStorageLayout(KEY));
    expect(() => {
      act(() => {
        result.current[1]({ activeMode: 'big' });
      });
    }).not.toThrow();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0] ?? '')).toContain('QuotaExceeded');
    // In-memory state still updates so the UI reflects the new value.
    expect(result.current[0]).toEqual({ activeMode: 'big' });
    setItemSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
