import { describe, it, expect, vi } from 'vitest';
import {
  createToolRegistry,
  makePanelSpecFromToolPick,
  type DockTool,
  type ToolCatalog,
  type ToolConfiguration,
} from '@/index';

const Editor: DockTool<{ filename: string }> = ({ params }) => <div>{params?.filename}</div>;

const catalog: ToolCatalog = {
  tools: [
    {
      id: 'editor',
      label: 'Editor',
      Component: Editor,
      configurations: [{ id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } }],
    },
  ],
};

describe('makePanelSpecFromToolPick', () => {
  it('resolves built-in configuration picks through the registry', () => {
    const registry = createToolRegistry(catalog);
    const spec = makePanelSpecFromToolPick({
      registry,
      id: 'panel-1',
      pick: { toolId: 'editor', configId: 'main', configSource: 'builtin' },
    });

    expect(spec).toEqual({
      id: 'panel-1',
      toolId: 'editor',
      title: 'main.tsx',
      params: { filename: 'main.tsx' },
    });
  });

  it('resolves saved configuration picks from savedConfigurations', () => {
    const registry = createToolRegistry(catalog);
    const saved: Record<string, ToolConfiguration[]> = {
      editor: [
        {
          id: 'favorite',
          label: 'Favorite',
          params: { filename: 'favorite.tsx' },
          source: 'saved',
        },
      ],
    };

    const spec = makePanelSpecFromToolPick({
      registry,
      id: 'panel-2',
      pick: { toolId: 'editor', configId: 'favorite', configSource: 'saved' },
      savedConfigurations: saved,
    });

    expect(spec).toEqual({
      id: 'panel-2',
      toolId: 'editor',
      title: 'Favorite',
      params: { filename: 'favorite.tsx' },
    });
  });

  it('uses saved fallback for collapsed auto picks when no built-in config exists', () => {
    const registry = createToolRegistry(catalog);
    const saved: Record<string, ToolConfiguration[]> = {
      editor: [{ id: 'saved-only', label: 'Saved Only', params: { filename: 'saved.tsx' } }],
    };

    const spec = makePanelSpecFromToolPick({
      registry,
      id: 'panel-3',
      pick: { toolId: 'editor', configId: 'saved-only', configSource: 'auto' },
      savedConfigurations: saved,
    });

    expect(spec.params).toEqual({ filename: 'saved.tsx' });
    expect(spec.title).toBe('Saved Only');
  });

  it('warns when a saved pick cannot be resolved', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const registry = createToolRegistry(catalog);

    const spec = makePanelSpecFromToolPick({
      registry,
      id: 'panel-4',
      pick: { toolId: 'editor', configId: 'missing', configSource: 'saved' },
      savedConfigurations: { editor: [] },
    });

    expect(spec).toEqual({ id: 'panel-4', toolId: 'editor' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("saved configuration 'missing'"));
    warn.mockRestore();
  });
});
