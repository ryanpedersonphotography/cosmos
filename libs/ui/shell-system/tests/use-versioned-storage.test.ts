import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useVersionedStorage } from '@/persistence';

const KEY = 'shell-system.test.versioned';

interface TextDocV2 {
  title: string;
  body: string;
}

/**
 * Migrator covering the documented matrix:
 *   - v0 (unversioned legacy) → adopt shape unchanged if `title`+`body` present
 *   - v1 → rename `text` field to `body`; lift to v2
 *   - unknown version → discard (return null)
 */
const migrateTextDoc = (legacy: unknown, fromVersion: number): TextDocV2 | null => {
  if (fromVersion === 0) {
    // Pre-envelope legacy data — adopt only if it already looks like v2.
    if (
      typeof legacy === 'object' &&
      legacy !== null &&
      typeof (legacy as { title?: unknown }).title === 'string' &&
      typeof (legacy as { body?: unknown }).body === 'string'
    ) {
      return legacy as TextDocV2;
    }
    return null;
  }
  if (fromVersion === 1) {
    const v1 = legacy as { title?: unknown; text?: unknown };
    if (typeof v1.title === 'string' && typeof v1.text === 'string') {
      return { title: v1.title, body: v1.text };
    }
    return null;
  }
  // Future version we don't know how to read — discard.
  return null;
};

const FALLBACK: TextDocV2 = { title: 'fresh', body: '' };

describe('useVersionedStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns fallback for a fresh (unseeded) key', () => {
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    expect(result.current[0]).toEqual(FALLBACK);
  });

  it('hydrates from a current-version envelope without invoking the migrator', () => {
    const stored = { version: 2, data: { title: 'hello', body: 'world' } };
    window.localStorage.setItem(KEY, JSON.stringify(stored));
    const migrate = vi.fn(migrateTextDoc);
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate,
      }),
    );
    expect(result.current[0]).toEqual({ title: 'hello', body: 'world' });
    expect(migrate).not.toHaveBeenCalled();
  });

  it('migrates a prior-version envelope through the migrator', () => {
    const v1Payload = { version: 1, data: { title: 'old', text: 'legacy body' } };
    window.localStorage.setItem(KEY, JSON.stringify(v1Payload));
    const onMigrationFailure = vi.fn();
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
        onMigrationFailure,
      }),
    );
    expect(result.current[0]).toEqual({ title: 'old', body: 'legacy body' });
    expect(onMigrationFailure).not.toHaveBeenCalled();
  });

  it('writes re-stamp migrated payloads at currentVersion on the next write', () => {
    const v1Payload = { version: 1, data: { title: 'old', text: 'legacy body' } };
    window.localStorage.setItem(KEY, JSON.stringify(v1Payload));
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    act(() => {
      result.current[1]({ title: 'old', body: 'updated body' });
    });
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      version: 2,
      data: { title: 'old', body: 'updated body' },
    });
  });

  it('discards when migrator returns null and fires onMigrationFailure', () => {
    const unknownPayload = { version: 99, data: { title: 'future' } };
    window.localStorage.setItem(KEY, JSON.stringify(unknownPayload));
    const onMigrationFailure = vi.fn();
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
        onMigrationFailure,
      }),
    );
    expect(result.current[0]).toEqual(FALLBACK);
    expect(onMigrationFailure).toHaveBeenCalledTimes(1);
    expect(onMigrationFailure).toHaveBeenCalledWith(KEY, 99);
  });

  it('treats unversioned legacy payloads as v0 and routes them through the migrator', () => {
    // A v0/unversioned payload that the migrator recognizes as a v2 shape.
    const legacy = { title: 'pre-envelope', body: 'still good' };
    window.localStorage.setItem(KEY, JSON.stringify(legacy));
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    expect(result.current[0]).toEqual(legacy);
  });

  it('discards corrupt JSON and fires onMigrationFailure with fromVersion=0', () => {
    window.localStorage.setItem(KEY, '{not valid json');
    const onMigrationFailure = vi.fn();
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
        onMigrationFailure,
      }),
    );
    expect(result.current[0]).toEqual(FALLBACK);
    expect(onMigrationFailure).toHaveBeenCalledTimes(1);
    expect(onMigrationFailure).toHaveBeenCalledWith(KEY, 0);
  });

  it('writes go through the envelope on the writer call', () => {
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    act(() => {
      result.current[1]({ title: 'next', body: 'next body' });
    });
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      version: 2,
      data: { title: 'next', body: 'next body' },
    });
    expect(result.current[0]).toEqual({ title: 'next', body: 'next body' });
  });

  it('writer accepts a (prev) => next function-updater', () => {
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    act(() => {
      result.current[1]({ title: 'a', body: '' });
    });
    act(() => {
      result.current[1]((prev) => ({ ...prev, body: 'b' }));
    });
    expect(result.current[0]).toEqual({ title: 'a', body: 'b' });
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({
      version: 2,
      data: { title: 'a', body: 'b' },
    });
  });

  it('re-reads under the new key when `key` changes between renders', () => {
    window.localStorage.setItem(
      'vk1',
      JSON.stringify({ version: 2, data: { title: 'k1', body: 'one' } }),
    );
    window.localStorage.setItem(
      'vk2',
      JSON.stringify({ version: 2, data: { title: 'k2', body: 'two' } }),
    );
    const { result, rerender } = renderHook(
      ({ key }: { key: string }) =>
        useVersionedStorage<TextDocV2>(key, FALLBACK, {
          currentVersion: 2,
          migrate: migrateTextDoc,
        }),
      { initialProps: { key: 'vk1' } },
    );
    expect(result.current[0]).toEqual({ title: 'k1', body: 'one' });
    rerender({ key: 'vk2' });
    expect(result.current[0]).toEqual({ title: 'k2', body: 'two' });
  });

  it('swallows write errors (quota exceeded) without throwing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
      }),
    );
    expect(() => {
      act(() => {
        result.current[1]({ title: 'big', body: 'big' });
      });
    }).not.toThrow();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0] ?? '')).toContain('QuotaExceeded');
    // In-memory state still updates so the UI reflects the new value.
    expect(result.current[0]).toEqual({ title: 'big', body: 'big' });
    setItemSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it('uses a custom storage backend when one is provided', () => {
    // In-memory Storage mock — proves the storage option is wired and the
    // SSR-safe `typeof window` guard isn't the only path.
    const backing = new Map<string, string>();
    const mockStorage: Storage = {
      get length() {
        return backing.size;
      },
      clear: () => {
        backing.clear();
      },
      getItem: (k: string) => backing.get(k) ?? null,
      key: (i: number) => Array.from(backing.keys())[i] ?? null,
      removeItem: (k: string) => {
        backing.delete(k);
      },
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
    };
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
        storage: mockStorage,
      }),
    );
    act(() => {
      result.current[1]({ title: 'custom', body: 'backend' });
    });
    expect(backing.get(KEY)).toEqual(
      JSON.stringify({ version: 2, data: { title: 'custom', body: 'backend' } }),
    );
    // window.localStorage was bypassed entirely.
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('is SSR-safe — without window or storage, returns fallback and never throws on writes', () => {
    // Simulate the SSR codepath by passing an explicit "no storage" via
    // a mock that throws on access. The real SSR path (typeof window ===
    // 'undefined') can't be reproduced in jsdom because window is always
    // defined; we exercise the same readFromStorage→fallback branch by
    // providing a storage option whose getItem throws synchronously.
    const throwSSR = (): never => {
      throw new Error('SSR: no storage');
    };
    const ssrLikeStorage: Storage = {
      get length(): number {
        return throwSSR();
      },
      clear: throwSSR,
      getItem: throwSSR,
      key: throwSSR,
      removeItem: throwSSR,
      setItem: throwSSR,
    };
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() =>
      useVersionedStorage<TextDocV2>(KEY, FALLBACK, {
        currentVersion: 2,
        migrate: migrateTextDoc,
        storage: ssrLikeStorage,
      }),
    );
    // Read silently falls back when storage.getItem throws.
    expect(result.current[0]).toEqual(FALLBACK);
    // Writes don't throw — error is caught and surfaced via a single warn.
    expect(() => {
      act(() => {
        result.current[1]({ title: 'a', body: 'b' });
      });
    }).not.toThrow();
    warnSpy.mockRestore();
  });
});
