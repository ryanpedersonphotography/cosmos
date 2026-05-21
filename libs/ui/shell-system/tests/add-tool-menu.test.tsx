import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, within } from '@testing-library/react';
import { AddToolMenu, createToolRegistry, type DockTool, type ToolCatalog } from '@/index';

const Editor: DockTool<{ filename: string }> = () => <div />;
const Notes: DockTool = () => <div />;

const catalog: ToolCatalog = {
  tools: [
    {
      id: 'editor',
      label: 'Editor',
      group: 'workspace',
      Component: Editor,
      configurations: [
        { id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } },
        { id: 'app', label: 'App.tsx', params: { filename: 'App.tsx' } },
      ],
    },
    {
      id: 'notes',
      label: 'Notes',
      group: 'workspace',
      Component: Notes,
    },
  ],
};

describe('AddToolMenu', () => {
  it('renders one button per tool when expandConfigurations is false', () => {
    const r = createToolRegistry(catalog);
    const onPick = vi.fn();
    const { container } = render(<AddToolMenu registry={r} onPick={onPick} />);
    const menu = container.querySelector('.shell-add-tool-menu');
    expect(menu).toBeTruthy();
    const items = within(menu as HTMLElement).getAllByRole('button');
    expect(items.length).toBe(2);
    expect(items.map((el) => el.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('Editor'), expect.stringContaining('Notes')]),
    );
  });

  it('collapsed-mode click emits configSource="auto" with the first built-in config', () => {
    const r = createToolRegistry(catalog);
    const onPick = vi.fn();
    const { getByText } = render(<AddToolMenu registry={r} onPick={onPick} />);
    void act(() => fireEvent.click(getByText(/Editor/)));
    expect(onPick).toHaveBeenCalledWith({
      toolId: 'editor',
      configId: 'main',
      configSource: 'auto',
    });
  });

  it('expands configurations into individual buttons when expandConfigurations is true', () => {
    const r = createToolRegistry(catalog);
    const onPick = vi.fn();
    const { container } = render(<AddToolMenu registry={r} expandConfigurations onPick={onPick} />);
    // Editor: 2 configurations + Notes: 1 fallback "Open" = 3 buttons.
    const menu = container.querySelector('.shell-add-tool-menu');
    const items = within(menu as HTMLElement).getAllByRole('button');
    expect(items.length).toBe(3);
  });

  it('fires onPick with configSource=builtin when a built-in configuration is clicked', () => {
    const r = createToolRegistry(catalog);
    const onPick = vi.fn();
    const { getByText } = render(<AddToolMenu registry={r} expandConfigurations onPick={onPick} />);
    void act(() => fireEvent.click(getByText('main.tsx')));
    expect(onPick).toHaveBeenCalledWith({
      toolId: 'editor',
      configId: 'main',
      configSource: 'builtin',
    });
  });

  it('surfaces savedConfigurations alongside built-ins and tags them configSource=saved', () => {
    const r = createToolRegistry(catalog);
    const onPick = vi.fn();
    const saved = {
      editor: [
        {
          id: 'my-preset',
          label: 'My Preset',
          params: { filename: 'fav.tsx' },
          source: 'saved' as const,
        },
      ],
    };
    const { getByText } = render(
      <AddToolMenu registry={r} expandConfigurations savedConfigurations={saved} onPick={onPick} />,
    );
    void act(() => fireEvent.click(getByText('My Preset')));
    expect(onPick).toHaveBeenCalledWith({
      toolId: 'editor',
      configId: 'my-preset',
      configSource: 'saved',
    });
  });

  it('groups tools by `group` key when present', () => {
    // After role demotion, group containers are <section aria-label=...>
    // which screen readers expose as role="region" via the section's
    // implicit-role-when-named behavior.
    const r = createToolRegistry(catalog);
    const { container } = render(<AddToolMenu registry={r} onPick={() => {}} />);
    const menu = container.querySelector('.shell-add-tool-menu');
    const groups = within(menu as HTMLElement).getAllByRole('region');
    expect(groups.length).toBe(1);
    expect(groups[0]?.getAttribute('aria-label')).toBe('workspace');
  });
});
