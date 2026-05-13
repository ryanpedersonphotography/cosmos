import { describe, it, expect, vi } from 'vitest';
import { createToolRegistry, type DockTool, type ToolCatalog } from '@/index';

const Editor: DockTool<{ filename: string }> = ({ params }) => (
  <div data-testid="editor">editor:{params?.filename}</div>
);
const Notes: DockTool = () => <div data-testid="notes">notes</div>;

const catalog: ToolCatalog = {
  tools: [
    {
      id: 'editor',
      label: 'Editor',
      Component: Editor,
      configurations: [
        { id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } },
        { id: 'app', label: 'App.tsx', params: { filename: 'App.tsx' } },
      ],
    },
    {
      id: 'notes',
      label: 'Notes',
      Component: Notes,
    },
  ],
};

describe('createToolRegistry', () => {
  it('flattens catalog into a tools record keyed by toolId', () => {
    const r = createToolRegistry(catalog);
    expect(Object.keys(r.tools).sort()).toEqual(['editor', 'notes']);
    expect(r.tools.editor).toBe(Editor);
    expect(r.tools.notes).toBe(Notes);
  });

  it('getDescriptor returns the full descriptor or undefined', () => {
    const r = createToolRegistry(catalog);
    expect(r.getDescriptor('editor')?.label).toBe('Editor');
    expect(r.getDescriptor('ghost')).toBeUndefined();
  });

  it('getConfiguration / resolveParams find the right preset', () => {
    const r = createToolRegistry(catalog);
    expect(r.getConfiguration('editor', 'app')?.label).toBe('App.tsx');
    expect(r.resolveParams('editor', 'app')).toEqual({ filename: 'App.tsx' });
    expect(r.resolveParams('editor', 'ghost')).toBeUndefined();
    expect(r.resolveParams('ghost', 'main')).toBeUndefined();
  });

  it('makePanelSpec bakes configuration params into the spec', () => {
    const r = createToolRegistry(catalog);
    const spec = r.makePanelSpec({
      id: 'p1',
      toolId: 'editor',
      configId: 'main',
    });
    expect(spec).toEqual({
      id: 'p1',
      toolId: 'editor',
      title: 'main.tsx',
      params: { filename: 'main.tsx' },
    });
  });

  it('makePanelSpec params/title arguments override resolved configuration', () => {
    const r = createToolRegistry(catalog);
    const spec = r.makePanelSpec({
      id: 'p2',
      toolId: 'editor',
      configId: 'main',
      title: 'Custom Title',
      params: { filename: 'OTHER.tsx' },
    });
    expect(spec.title).toBe('Custom Title');
    expect(spec.params).toEqual({ filename: 'OTHER.tsx' });
  });

  it('makePanelSpec handles unknown toolId / unknown configId with a dev warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = createToolRegistry(catalog);
    const spec = r.makePanelSpec({ id: 'p3', toolId: 'ghost' });
    expect(spec).toEqual({ id: 'p3', toolId: 'ghost' });
    expect(warn).toHaveBeenCalled();
    expect(String(warn.mock.calls.find((c) => String(c[0]).includes("'ghost'"))?.[0] ?? '')).toContain('unknown toolId');

    warn.mockClear();
    const spec2 = r.makePanelSpec({
      id: 'p4',
      toolId: 'editor',
      configId: 'missing',
    });
    expect(spec2).toEqual({ id: 'p4', toolId: 'editor' });
    expect(
      String(
        warn.mock.calls.find((c) =>
          String(c[0]).includes("no configuration 'missing'"),
        )?.[0] ?? '',
      ),
    ).toContain('missing');
    warn.mockRestore();
  });

  it('listTools and listConfigurations return catalog data in order', () => {
    const r = createToolRegistry(catalog);
    expect(r.listTools().map((t) => t.id)).toEqual(['editor', 'notes']);
    expect(r.listConfigurations('editor').map((c) => c.id)).toEqual([
      'main',
      'app',
    ]);
    expect(r.listConfigurations('notes')).toEqual([]);
    expect(r.listConfigurations('ghost')).toEqual([]);
  });

  it('warns on duplicate tool ids and keeps the later entry', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dup: ToolCatalog = {
      tools: [
        { id: 'x', label: 'First', Component: Notes },
        { id: 'x', label: 'Second', Component: Editor },
      ],
    };
    const r = createToolRegistry(dup);
    expect(r.getDescriptor('x')?.label).toBe('Second');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
