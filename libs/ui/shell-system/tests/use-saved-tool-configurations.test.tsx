import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  useSavedToolConfigurations,
  type SavedConfigurationsStorage,
  type ToolConfiguration,
} from '@/index';

const PREFIX = 'shell-system.tool-config.';

beforeEach(() => {
  window.localStorage.clear();
});

describe('useSavedToolConfigurations — default localStorage adapter', () => {
  it('save persists a configuration and exposes it via configurations[toolId]', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() =>
      result.current.save('editor', {
        id: 'fav',
        label: 'Favorite',
        params: { filename: 'fav.tsx' },
      }),
    );
    expect(result.current.configurations.editor).toEqual([
      {
        id: 'fav',
        label: 'Favorite',
        params: { filename: 'fav.tsx' },
        source: 'saved',
      },
    ]);
    expect(
      JSON.parse(window.localStorage.getItem(`${PREFIX}editor`)!),
    ).toEqual([
      {
        id: 'fav',
        label: 'Favorite',
        params: { filename: 'fav.tsx' },
        source: 'saved',
      },
    ]);
  });

  it('remove drops a configuration by id', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.save('editor', {
        id: 'a',
        label: 'A',
        params: {},
      });
      result.current.save('editor', {
        id: 'b',
        label: 'B',
        params: {},
      });
    });
    act(() => result.current.remove('editor', 'a'));
    expect(
      (result.current.configurations.editor ?? []).map((c) => c.id),
    ).toEqual(['b']);
  });

  it('replaceAll overwrites the full array', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() =>
      result.current.replaceAll('editor', [
        { id: 'x', label: 'X', params: {} },
        { id: 'y', label: 'Y', params: {} },
      ]),
    );
    expect(
      (result.current.configurations.editor ?? []).map((c) => c.id),
    ).toEqual(['x', 'y']);
  });

  it('save replaces an existing entry with the same id', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() =>
      result.current.save('editor', {
        id: 'a',
        label: 'A',
        params: { v: 1 },
      }),
    );
    act(() =>
      result.current.save('editor', {
        id: 'a',
        label: 'A (updated)',
        params: { v: 2 },
      }),
    );
    expect(result.current.configurations.editor).toEqual([
      {
        id: 'a',
        label: 'A (updated)',
        params: { v: 2 },
        source: 'saved',
      },
    ]);
  });

  it('configurations proxy lazily hydrates a previously-unread toolId from storage', async () => {
    window.localStorage.setItem(
      `${PREFIX}editor`,
      JSON.stringify([{ id: 's', label: 'Stored', params: {}, source: 'saved' }]),
    );
    const { result, rerender } = renderHook(() => useSavedToolConfigurations());
    // First read returns [] but schedules a hydrate microtask.
    expect(result.current.configurations.editor).toEqual([]);
    await new Promise<void>((r) => queueMicrotask(r));
    rerender();
    expect((result.current.configurations.editor ?? []).map((c) => c.id)).toEqual(['s']);
  });

  it('clear wipes every saved configuration for every touched tool', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.save('editor', { id: 'a', label: 'A', params: {} });
      result.current.save('notes', { id: 'b', label: 'B', params: {} });
    });
    act(() => result.current.clear());
    expect(Object.keys(result.current.configurations)).toEqual([]);
    expect(window.localStorage.getItem(`${PREFIX}editor`)).toBe('[]');
    expect(window.localStorage.getItem(`${PREFIX}notes`)).toBe('[]');
  });
});

describe('useSavedToolConfigurations — pluggable storage', () => {
  it('reads + writes via a custom storage adapter', () => {
    const mem: Record<string, ToolConfiguration<unknown>[]> = {};
    const adapter: SavedConfigurationsStorage = {
      read: (toolId) => mem[toolId] ?? [],
      write: (toolId, configs) => {
        mem[toolId] = configs;
      },
    };
    const readSpy = vi.spyOn(adapter, 'read');
    const writeSpy = vi.spyOn(adapter, 'write');
    const { result } = renderHook(() => useSavedToolConfigurations({ storage: adapter }));
    act(() =>
      result.current.save('editor', { id: 'a', label: 'A', params: {} }),
    );
    expect(writeSpy).toHaveBeenCalled();
    expect(mem.editor?.length).toBe(1);
    readSpy.mockRestore();
    writeSpy.mockRestore();
  });
});
