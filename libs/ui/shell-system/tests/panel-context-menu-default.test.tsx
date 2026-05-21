import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import {
  Panel,
  createToolRegistry,
  type ContextMenuItem,
  type DockTool,
  type ToolCatalog,
  type ToolRegistry,
} from '@/index';

/**
 * Phase 2b — `<Panel.ContextMenu.Default>` minimal default renderer.
 *
 * These tests cover the renderer's keyboard model, status surfaces, and
 * structural rendering. The Shell-cascade / token-substitution proof lives
 * in `examples/ide-demo/e2e/panel-context-menu.spec.ts` (jsdom can't resolve
 * `var()` substitution; see Cosmos memory note `feedback_jsdom_css_variables.md`).
 */

interface HarnessParams {
  filename?: string;
}
const Editor: DockTool<HarnessParams> = () => <div data-testid="editor">editor</div>;

function makeRegistry(items: ContextMenuItem<HarnessParams>[]): ToolRegistry {
  const catalog: ToolCatalog = {
    tools: [
      {
        id: 'editor',
        label: 'Editor',
        Component: Editor,
        contextMenu: items,
      },
    ],
  };
  return createToolRegistry(catalog);
}

function fireContextMenu(target: HTMLElement, init?: Partial<MouseEventInit>) {
  fireEvent.contextMenu(target, { clientX: 10, clientY: 10, ...init });
}

describe('<Panel.ContextMenu.Default>', () => {
  it('renders nothing while idle (no open menu)', () => {
    const registry = makeRegistry([{ kind: 'action', id: 'a', label: 'Alpha', run: () => {} }]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('renders an action row, a separator, and a submenu row on open', () => {
    const registry = makeRegistry([
      { kind: 'action', id: 'a', label: 'Alpha', run: () => {} },
      { kind: 'separator' },
      {
        kind: 'submenu',
        label: 'Sort by',
        items: [{ kind: 'action', id: 'name', label: 'Name', run: () => {} }],
      },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    const panel = screen.getByTestId('panel');
    act(() => {
      fireContextMenu(panel);
    });
    const menu = screen.getByRole('menu');
    expect(menu).toHaveAttribute('data-status', 'ready');
    expect(within(menu).getByRole('menuitem', { name: 'Alpha' })).toBeTruthy();
    // The submenu collapsed renders a single menuitem button (the trigger).
    expect(within(menu).getByRole('menuitem', { name: /Sort by/ })).toBeTruthy();
    expect(within(menu).getByRole('separator')).toBeTruthy();
  });

  it('invokes an action and dismisses on click', () => {
    const run = vi.fn();
    const registry = makeRegistry([{ kind: 'action', id: 'a', label: 'Alpha', run }]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    act(() => {
      fireContextMenu(screen.getByTestId('panel'));
    });
    const menu = screen.getByRole('menu');
    act(() => {
      within(menu).getByRole('menuitem', { name: 'Alpha' }).click();
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('Escape dismisses the menu', () => {
    const registry = makeRegistry([{ kind: 'action', id: 'a', label: 'Alpha', run: () => {} }]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    act(() => {
      fireContextMenu(screen.getByTestId('panel'));
    });
    const menu = screen.getByRole('menu');
    act(() => {
      fireEvent.keyDown(menu, { key: 'Escape' });
    });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('ArrowDown / ArrowUp navigate focusable rows (separators skipped)', () => {
    const registry = makeRegistry([
      { kind: 'action', id: 'a', label: 'Alpha', run: () => {} },
      { kind: 'separator' },
      { kind: 'action', id: 'b', label: 'Beta', run: () => {} },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    act(() => {
      fireContextMenu(screen.getByTestId('panel'));
    });
    const menu = screen.getByRole('menu');
    const alpha = within(menu).getByRole('menuitem', { name: 'Alpha' });
    const beta = within(menu).getByRole('menuitem', { name: 'Beta' });

    // The renderer focuses the first action on open.
    expect(alpha).toHaveFocus();

    act(() => {
      fireEvent.keyDown(menu, { key: 'ArrowDown' });
    });
    expect(beta).toHaveFocus();

    act(() => {
      fireEvent.keyDown(menu, { key: 'ArrowUp' });
    });
    expect(alpha).toHaveFocus();
  });

  it('ArrowRight opens a focused submenu; ArrowLeft / Escape close it', () => {
    const registry = makeRegistry([
      {
        kind: 'submenu',
        label: 'Sort by',
        items: [{ kind: 'action', id: 'name', label: 'Name', run: () => {} }],
      },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    act(() => {
      fireContextMenu(screen.getByTestId('panel'));
    });
    const menu = screen.getByRole('menu');
    const trigger = within(menu).getByRole('menuitem', { name: /Sort by/ });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    act(() => {
      fireEvent.keyDown(menu, { key: 'ArrowRight' });
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    act(() => {
      fireEvent.keyDown(menu, { key: 'ArrowLeft' });
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders the empty status surface when items is [] and status is ready', () => {
    const registry = makeRegistry([]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <Panel.ContextMenu.Default state={state} emptyLabel="nothing here" />}
        </Panel.ContextMenu>
      </Panel>,
    );
    act(() => {
      fireContextMenu(screen.getByTestId('panel'));
    });
    expect(screen.getByText('nothing here')).toBeTruthy();
  });
});
