import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import {
  createToolRegistry,
  ToolHost,
  type DockTool,
  type ToolCatalog,
} from '@/index';

const Editor: DockTool<{ filename: string }> = ({ params }) => (
  <div data-testid="ed">{params?.filename ?? '(none)'}</div>
);

const catalog: ToolCatalog = {
  tools: [
    {
      id: 'editor',
      label: 'Editor',
      Component: Editor,
      configurations: [
        { id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } },
      ],
    },
  ],
};

describe('ToolHost', () => {
  it('renders the tool with the resolved configuration params', () => {
    const r = createToolRegistry(catalog);
    const { getByTestId } = render(
      <ToolHost registry={r} toolId="editor" configId="main" />,
    );
    expect(getByTestId('ed').textContent).toBe('main.tsx');
  });

  it('explicit params override the configuration', () => {
    const r = createToolRegistry(catalog);
    const { getByTestId } = render(
      <ToolHost
        registry={r}
        toolId="editor"
        configId="main"
        params={{ filename: 'overridden.tsx' }}
      />,
    );
    expect(getByTestId('ed').textContent).toBe('overridden.tsx');
  });

  it('renders fallback + dev-warns when toolId is unknown', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = createToolRegistry(catalog);
    const { getByText } = render(
      <ToolHost registry={r} toolId="ghost" fallback={<span>fallback</span>} />,
    );
    expect(getByText('fallback')).toBeDefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('renders fallback when configId is unknown', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = createToolRegistry(catalog);
    const { getByText } = render(
      <ToolHost
        registry={r}
        toolId="editor"
        configId="missing"
        fallback={<span>fb</span>}
      />,
    );
    expect(getByText('fb')).toBeDefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('renders the tool with undefined params when neither configId nor params is given', () => {
    const r = createToolRegistry(catalog);
    const { getByTestId } = render(<ToolHost registry={r} toolId="editor" />);
    expect(getByTestId('ed').textContent).toBe('(none)');
  });
});
