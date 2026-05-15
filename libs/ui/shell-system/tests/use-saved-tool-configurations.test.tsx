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
    act(() => {
      result.current.save('editor', {
        id: 'fav',
        label: 'Favorite',
        params: { filename: 'fav.tsx' },
      });
    });
    expect(result.current.configurations.editor).toEqual([
      {
        id: 'fav',
        label: 'Favorite',
        params: { filename: 'fav.tsx' },
        source: 'saved',
      },
    ]);
    expect(JSON.parse(window.localStorage.getItem(`${PREFIX}editor`)!)).toEqual([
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
    act(() => {
      result.current.remove('editor', 'a');
    });
    expect((result.current.configurations.editor ?? []).map((c) => c.id)).toEqual(['b']);
  });

  it('replaceAll overwrites the full array', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.replaceAll('editor', [
        { id: 'x', label: 'X', params: {} },
        { id: 'y', label: 'Y', params: {} },
      ]);
    });
    expect((result.current.configurations.editor ?? []).map((c) => c.id)).toEqual(['x', 'y']);
  });

  it('save replaces an existing entry with the same id', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.save('editor', {
        id: 'a',
        label: 'A',
        params: { v: 1 },
      });
    });
    act(() => {
      result.current.save('editor', {
        id: 'a',
        label: 'A (updated)',
        params: { v: 2 },
      });
    });
    expect(result.current.configurations.editor).toEqual([
      {
        id: 'a',
        label: 'A (updated)',
        params: { v: 2 },
        source: 'saved',
      },
    ]);
  });

  it('hydrates declared toolIds from storage on mount via useEffect', () => {
    window.localStorage.setItem(
      `${PREFIX}editor`,
      JSON.stringify([{ id: 's', label: 'Stored', params: {}, source: 'saved' }]),
    );
    const { result } = renderHook(() => useSavedToolConfigurations({ toolIds: ['editor'] }));
    expect((result.current.configurations.editor ?? []).map((c) => c.id)).toEqual(['s']);
  });

  it('preload(toolId) hydrates a single toolId on demand', () => {
    window.localStorage.setItem(
      `${PREFIX}editor`,
      JSON.stringify([{ id: 'p', label: 'Preloaded', params: {}, source: 'saved' }]),
    );
    const { result } = renderHook(() => useSavedToolConfigurations());
    expect(result.current.configurations.editor).toBeUndefined();
    act(() => {
      result.current.preload('editor');
    });
    expect((result.current.configurations.editor ?? []).map((c) => c.id)).toEqual(['p']);
  });

  it('update(toolId, configId, patch) patches a saved configuration in place', () => {
    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.save('editor', {
        id: 'a',
        label: 'Old label',
        params: { v: 1 },
      });
    });
    act(() => {
      result.current.update('editor', 'a', {
        label: 'New label',
        description: 'patched',
      });
    });
    expect(result.current.configurations.editor).toEqual([
      {
        id: 'a',
        label: 'New label',
        description: 'patched',
        params: { v: 1 },
        source: 'saved',
      },
    ]);
  });

  it('clear wipes every saved configuration for every tool — including untouched-but-on-disk', () => {
    // Pre-seed localStorage with an entry the hook has never read or written
    // this session. The old `clear()` only wiped tools tracked in-memory, so
    // untouched-but-on-disk entries survived. New contract: storage.clear()
    // owns the wipe.
    window.localStorage.setItem(
      `${PREFIX}untouched`,
      JSON.stringify([{ id: 'orphan', label: 'orphan', params: {}, source: 'saved' }]),
    );

    const { result } = renderHook(() => useSavedToolConfigurations());
    act(() => {
      result.current.save('editor', { id: 'a', label: 'A', params: {} });
      result.current.save('notes', { id: 'b', label: 'B', params: {} });
    });
    act(() => {
      result.current.clear();
    });
    expect(Object.keys(result.current.configurations)).toEqual([]);
    expect(window.localStorage.getItem(`${PREFIX}editor`)).toBe(null);
    expect(window.localStorage.getItem(`${PREFIX}notes`)).toBe(null);
    expect(window.localStorage.getItem(`${PREFIX}untouched`)).toBe(null);
  });
});

describe('useSavedToolConfigurations — pluggable storage', () => {
  it('reads + writes via a custom storage adapter', () => {
    const mem: Record<string, ToolConfiguration[]> = {};
    const adapter: SavedConfigurationsStorage = {
      read: (toolId) => mem[toolId] ?? [],
      write: (toolId, configs) => {
        mem[toolId] = configs;
      },
      clear: () => {
        for (const k of Object.keys(mem)) {
          mem[k] = [];
        }
      },
    };
    const readSpy = vi.spyOn(adapter, 'read');
    const writeSpy = vi.spyOn(adapter, 'write');
    const { result } = renderHook(() => useSavedToolConfigurations({ storage: adapter }));
    act(() => {
      result.current.save('editor', { id: 'a', label: 'A', params: {} });
    });
    expect(writeSpy).toHaveBeenCalled();
    expect(mem.editor?.length).toBe(1);
    readSpy.mockRestore();
    writeSpy.mockRestore();
  });
});
