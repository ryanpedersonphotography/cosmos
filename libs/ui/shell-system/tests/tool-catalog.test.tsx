import { describe, it, expect, vi } from 'vitest';
import {
  composeRegistries,
  createToolRegistry,
  type ContextMenuCtx,
  type ContextMenuItem,
  type DockTool,
  type ToolCatalog,
  type ToolDescriptor,
} from '@/index';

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
    expect(
      String(warn.mock.calls.find((c) => String(c[0]).includes("'ghost'"))?.[0] ?? ''),
    ).toContain('unknown toolId');

    warn.mockClear();
    const spec2 = r.makePanelSpec({
      id: 'p4',
      toolId: 'editor',
      configId: 'missing',
    });
    expect(spec2).toEqual({ id: 'p4', toolId: 'editor' });
    expect(
      String(
        warn.mock.calls.find((c) => String(c[0]).includes("no configuration 'missing'"))?.[0] ?? '',
      ),
    ).toContain('missing');
    warn.mockRestore();
  });

  it('listTools and listConfigurations return catalog data in order', () => {
    const r = createToolRegistry(catalog);
    expect(r.listTools().map((t) => t.id)).toEqual(['editor', 'notes']);
    expect(r.listConfigurations('editor').map((c) => c.id)).toEqual(['main', 'app']);
    expect(r.listConfigurations('notes')).toEqual([]);
    expect(r.listConfigurations('ghost')).toEqual([]);
  });

  it('warns on duplicate tool ids, merges into a single entry, later wins per field', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dup: ToolCatalog = {
      tools: [
        { id: 'x', label: 'First', Component: Notes },
        { id: 'x', label: 'Second', Component: Editor },
      ],
    };
    const r = createToolRegistry(dup);
    expect(r.getDescriptor('x')?.label).toBe('Second');
    expect(r.listTools()).toHaveLength(1);
    expect(r.listTools()[0]?.label).toBe('Second');
    expect(r.tools.x).toBe(Editor);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('unions configurations across duplicate tool ids within a single catalog', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dup: ToolCatalog = {
      tools: [
        {
          id: 'shared',
          label: 'A',
          Component: Editor,
          configurations: [{ id: 'x', label: 'X', params: { filename: 'x.tsx' } }],
        },
        {
          id: 'shared',
          label: 'B',
          Component: Editor,
          configurations: [{ id: 'y', label: 'Y', params: { filename: 'y.tsx' } }],
        },
      ],
    };
    const r = createToolRegistry(dup);
    expect(
      r
        .listConfigurations('shared')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['x', 'y']);
    expect(r.getDescriptor('shared')?.label).toBe('B');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('preserves first-appearance order when merging duplicates mid-catalog', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dup: ToolCatalog = {
      tools: [
        { id: 'a', label: 'A', Component: Notes },
        { id: 'b', label: 'B', Component: Notes },
        { id: 'a', label: 'A-dup', Component: Editor },
      ],
    };
    const r = createToolRegistry(dup);
    expect(r.listTools().map((t) => t.id)).toEqual(['a', 'b']);
    expect(r.getDescriptor('a')?.label).toBe('A-dup');
    warn.mockRestore();
  });

  it('equivalence: createToolRegistry([A,B]) matches composeRegistries(create([A]), create([B]))', () => {
    const [editorTool, notesTool] = catalog.tools;
    if (!editorTool || !notesTool) throw new Error('catalog fixture changed');

    const single = createToolRegistry(catalog);
    const composed = composeRegistries(
      createToolRegistry({ tools: [editorTool] }),
      createToolRegistry({ tools: [notesTool] }),
    );

    expect(single.listTools().map((t) => ({ id: t.id, label: t.label }))).toEqual(
      composed.listTools().map((t) => ({ id: t.id, label: t.label })),
    );
    expect(single.listConfigurations('editor').map((c) => c.id)).toEqual(
      composed.listConfigurations('editor').map((c) => c.id),
    );
  });
});

/**
 * Type-only assertions for the Phase 1 `contextMenu` seam on `ToolDescriptor`.
 *
 * These tests have no runtime semantics — the load-bearing artifact is that
 * the file typechecks. Each case declares a literal at a target type so the
 * compiler proves the type's shape. `expect(...)` calls keep the values
 * formally "used" so eslint stays quiet; they never fail at runtime.
 *
 * If you add a new variant to `ContextMenuItem` (don't, without a real use
 * case — see ToolDescriptor.contextMenu JSDoc), extend the static-array
 * case below to cover it.
 */
describe('contextMenu type seam (type-only)', () => {
  it('accepts a static ContextMenuItem array with action / separator / submenu', () => {
    const items: ContextMenuItem<{ filename: string }>[] = [
      {
        kind: 'action',
        id: 'open',
        label: 'Open',
        run: (ctx) => {
          void ctx.panelId;
          void ctx.toolId;
          void ctx.params?.filename;
        },
      },
      {
        kind: 'action',
        id: 'open-with-icon',
        label: 'Open with…',
        icon: '📂',
        disabled: false,
        run: () => {},
      },
      { kind: 'separator' },
      {
        kind: 'submenu',
        label: 'Recent',
        items: [
          {
            kind: 'action',
            id: 'recent-1',
            label: 'main.tsx',
            run: () => {},
          },
        ],
      },
    ];
    expect(items).toHaveLength(4);
  });

  it('accepts a sync resolver returning ContextMenuItem[]', () => {
    const resolver: NonNullable<ToolDescriptor<{ filename: string }>['contextMenu']> = (ctx) => [
      {
        kind: 'action',
        id: 'reload',
        label: `Reload ${ctx.params?.filename ?? '(unsaved)'}`,
        run: () => {},
      },
    ];
    expect(typeof resolver).toBe('function');
  });

  it('accepts an async resolver returning Promise<ContextMenuItem[]>', () => {
    const resolver: NonNullable<ToolDescriptor<{ filename: string }>['contextMenu']> = async (
      ctx,
    ) => {
      await Promise.resolve();
      const filename: string | undefined = ctx.params?.filename;
      return [
        {
          kind: 'action',
          id: 'fetch-related',
          label: `Find references to ${filename ?? '?'}`,
          run: async () => {
            await Promise.resolve();
          },
        },
      ];
    };
    expect(typeof resolver).toBe('function');
  });

  it('threads TParams through submenu items recursively', () => {
    interface Params {
      rootPath: string;
    }
    const items: ContextMenuItem<Params>[] = [
      {
        kind: 'submenu',
        label: 'Files',
        items: [
          {
            kind: 'submenu',
            label: 'In current root',
            items: [
              {
                kind: 'action',
                id: 'list',
                label: 'List',
                run: (ctx: ContextMenuCtx<Params>) => {
                  const root: string | undefined = ctx.params?.rootPath;
                  void root;
                },
              },
            ],
          },
        ],
      },
    ];
    expect(items).toHaveLength(1);
  });

  it('threads TParams through ToolDescriptor.contextMenu when set on a descriptor', () => {
    const EditorTool: DockTool<{ filename: string }> = () => null;
    const descriptor: ToolDescriptor<{ filename: string }> = {
      id: 'editor',
      label: 'Editor',
      Component: EditorTool,
      contextMenu: [
        {
          kind: 'action',
          id: 'save',
          label: 'Save',
          run: (ctx) => {
            const name: string | undefined = ctx.params?.filename;
            void name;
          },
        },
      ],
    };
    expect(descriptor.id).toBe('editor');
  });

  it('allows omitting contextMenu (the field is optional)', () => {
    const Tool: DockTool<{ name: string }> = () => null;
    const descriptor: ToolDescriptor<{ name: string }> = {
      id: 'no-menu',
      label: 'No Menu',
      Component: Tool,
    };
    expect(descriptor.contextMenu).toBeUndefined();
  });
});
