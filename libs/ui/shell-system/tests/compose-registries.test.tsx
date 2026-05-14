import { describe, it, expect, vi } from 'vitest';
import {
  composeRegistries,
  createToolRegistry,
  defineTool,
  defineConfiguration,
  type DockTool,
} from '@/index';

const A: DockTool<{ a: string }> = ({ params }) => <span>a:{params?.a}</span>;
const B: DockTool<{ b: number }> = ({ params }) => <span>b:{params?.b}</span>;
const A2: DockTool<{ a: string }> = ({ params }) => <span>a2:{params?.a}</span>;

const registryA = createToolRegistry({
  tools: [
    {
      id: 'shared',
      label: 'A version',
      Component: A,
      configurations: [
        { id: 'x', label: 'X-A', params: { a: 'x' } },
      ],
    },
    {
      id: 'only-a',
      label: 'A only',
      Component: A,
    },
  ],
});

const registryB = createToolRegistry({
  tools: [
    {
      id: 'shared',
      label: 'B version',
      Component: A2,
      configurations: [
        { id: 'y', label: 'Y-B', params: { a: 'y' } },
      ],
    },
    {
      id: 'only-b',
      label: 'B only',
      Component: B,
    },
  ],
});

describe('composeRegistries', () => {
  it('merges tools from multiple registries, later wins on duplicates', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const merged = composeRegistries(registryA, registryB);
    expect(merged.listTools().map((t) => t.id).sort()).toEqual([
      'only-a',
      'only-b',
      'shared',
    ]);
    expect(merged.getDescriptor('shared')?.label).toBe('B version');
    expect(merged.tools.shared).toBe(A2);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('merges configurations across duplicate tool ids (union)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const merged = composeRegistries(registryA, registryB);
    const configs = merged.listConfigurations('shared');
    expect(configs.map((c) => c.id).sort()).toEqual(['x', 'y']);
    warn.mockRestore();
  });

  it('returns an equivalent registry when called with one input', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sole = composeRegistries(registryA);
    expect(sole.listTools().map((t) => t.id).sort()).toEqual([
      'only-a',
      'shared',
    ]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('makePanelSpec works on the merged registry like a native one', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const merged = composeRegistries(registryA, registryB);
    const spec = merged.makePanelSpec({
      id: 'p',
      toolId: 'shared',
      configId: 'x',
    });
    expect(spec).toEqual({
      id: 'p',
      toolId: 'shared',
      title: 'X-A',
      params: { a: 'x' },
    });
    warn.mockRestore();
  });

  it('warns when later registry overrides an existing configuration id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const overrideConfig = createToolRegistry({
      tools: [
        {
          id: 'shared',
          label: 'A2',
          Component: A,
          configurations: [{ id: 'x', label: 'X-NEW', params: { a: 'x2' } }],
        },
      ],
    });
    const merged = composeRegistries(registryA, overrideConfig);
    expect(merged.resolveParams('shared', 'x')).toEqual({ a: 'x2' });
    const configWarns = warn.mock.calls.filter((c) =>
      String(c[0]).includes("configuration 'x'"),
    );
    expect(configWarns.length).toBeGreaterThanOrEqual(1);
    warn.mockRestore();
  });
});

describe('defineTool / defineConfiguration', () => {
  it('defineTool is an identity helper that preserves the value', () => {
    const t = defineTool<{ filename: string }>({
      id: 't1',
      label: 'T1',
      Component: ({ params }) => <span>{params?.filename}</span>,
    });
    expect(t.id).toBe('t1');
    expect(t.label).toBe('T1');
  });

  it('defineConfiguration is an identity helper that preserves the value', () => {
    const c = defineConfiguration<{ filename: string }>({
      id: 'c1',
      label: 'C1',
      params: { filename: 'a' },
    });
    expect(c.id).toBe('c1');
    expect(c.params.filename).toBe('a');
  });
});
