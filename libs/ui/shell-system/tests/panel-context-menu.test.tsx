import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  Panel,
  createToolRegistry,
  usePanelContextMenu,
  type ContextMenuCtx,
  type ContextMenuItem,
  type DockTool,
  type PanelContextMenuState,
  type ToolCatalog,
  type ToolRegistry,
} from '@/index';

/**
 * Phase 2a — `<Panel.ContextMenu>` trigger seam.
 *
 * The render-prop test harness below is reused across cases. Cases swap the
 * tool's `contextMenu` shape (static array | sync resolver | async resolver
 * | thrower) and the rendered chrome (a minimal list-of-buttons matching
 * `state.items`).
 */

/** A bare-bones chrome that renders each action item as a button. */
function HarnessChrome<T>({ state }: { state: PanelContextMenuState<T> }) {
  if (!state.position) return null;
  return (
    <div data-testid="menu" role="menu" data-status={state.status}>
      {state.items.map((item, idx) => {
        if (item.kind === 'separator') {
          return <hr key={`sep-${idx}`} data-testid="separator" />;
        }
        if (item.kind === 'submenu') {
          return (
            <div key={`sub-${item.label}`} data-testid="submenu">
              {item.label}
            </div>
          );
        }
        const busy = state.pending.has(item.id);
        return (
          <button
            key={item.id}
            type="button"
            data-testid={`item-${item.id}`}
            aria-busy={busy ? 'true' : undefined}
            onClick={() => {
              state.invoke(item);
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

interface HarnessParams {
  filename?: string;
}
const Editor: DockTool<HarnessParams> = ({ params }) => (
  <div data-testid="editor">{params?.filename ?? 'untitled'}</div>
);

function makeRegistry(
  contextMenu?:
    | ContextMenuItem<HarnessParams>[]
    | ((
        ctx: ContextMenuCtx<HarnessParams>,
      ) => ContextMenuItem<HarnessParams>[] | Promise<ContextMenuItem<HarnessParams>[]>),
): ToolRegistry {
  const catalog: ToolCatalog = {
    tools: [
      {
        id: 'editor',
        label: 'Editor',
        Component: Editor,
        contextMenu,
      },
    ],
  };
  return createToolRegistry(catalog);
}

function fireContextMenu(target: HTMLElement, init?: Partial<MouseEventInit>) {
  fireEvent.contextMenu(target, { clientX: 10, clientY: 10, ...init });
}

describe('<Panel.ContextMenu>', () => {
  it('renders nothing while idle (no right-click yet)', () => {
    const registry = makeRegistry([{ kind: 'action', id: 'noop', label: 'Noop', run: () => {} }]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    expect(screen.queryByTestId('menu')).toBeNull();
  });

  it('opens with static descriptor items on right-click and reports status=ready', () => {
    const onRun = vi.fn();
    const registry = makeRegistry([
      { kind: 'action', id: 'open', label: 'Open', run: onRun },
      { kind: 'separator' },
      {
        kind: 'submenu',
        label: 'Recent',
        items: [{ kind: 'action', id: 'r1', label: 'r1', run: () => {} }],
      },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body data-testid="body">body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    const panel = screen.getByTestId('panel');
    fireContextMenu(panel);
    const menu = screen.getByTestId('menu');
    expect(menu.getAttribute('data-status')).toBe('ready');
    expect(screen.getByTestId('item-open')).toBeInTheDocument();
    expect(screen.getByTestId('separator')).toBeInTheDocument();
    expect(screen.getByTestId('submenu')).toBeInTheDocument();
  });

  it('threads ctx (panelId, toolId, params) into the action run callback', () => {
    let observed: ContextMenuCtx<HarnessParams> | null = null;
    const registry = makeRegistry([
      {
        kind: 'action',
        id: 'capture',
        label: 'Capture',
        run: (ctx) => {
          observed = ctx;
        },
      },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu
          registry={registry}
          toolId="editor"
          panelId="p1"
          params={{ filename: 'main.tsx' }}
        >
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    fireEvent.click(screen.getByTestId('item-capture'));
    expect(observed).toEqual({
      panelId: 'p1',
      toolId: 'editor',
      params: { filename: 'main.tsx' },
    });
  });

  it('resolves a sync callback and merges items in order', () => {
    const registry = makeRegistry((ctx) => [
      { kind: 'action', id: 'sync-1', label: `from-${ctx.toolId}`, run: () => {} },
      { kind: 'action', id: 'sync-2', label: 'two', run: () => {} },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('item-sync-1')).toHaveTextContent('from-editor');
    expect(screen.getByTestId('item-sync-2')).toBeInTheDocument();
  });

  it('shows loading status then resolves async items via the Suspense boundary', async () => {
    let resolve!: (items: ContextMenuItem<HarnessParams>[]) => void;
    const pending = new Promise<ContextMenuItem<HarnessParams>[]>((r) => {
      resolve = r;
    });
    const registry = makeRegistry(() => pending);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('menu').getAttribute('data-status')).toBe('loading');
    await act(async () => {
      resolve([{ kind: 'action', id: 'async-ok', label: 'Async Ok', run: () => {} }]);
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(screen.getByTestId('menu').getAttribute('data-status')).toBe('ready');
    });
    expect(screen.getByTestId('item-async-ok')).toBeInTheDocument();
  });

  it('flips status=error when the async resolver rejects', async () => {
    // Vitest treats unhandled-rejection warnings as test failures unless the
    // promise is caught. The Suspense path catches it via the error boundary.
    const registry = makeRegistry(() => Promise.reject(new Error('boom')));
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    // Silence the expected error logging.
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fireContextMenu(screen.getByTestId('panel'));
    await waitFor(() => {
      expect(screen.getByTestId('menu').getAttribute('data-status')).toBe('error');
    });
    errSpy.mockRestore();
  });

  it('tracks pending state on an async action and clears on settle', async () => {
    let resolveAction!: () => void;
    const actionPromise = new Promise<void>((r) => {
      resolveAction = r;
    });
    const registry = makeRegistry([
      {
        kind: 'action',
        id: 'slow',
        label: 'Slow',
        run: () => actionPromise,
      },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    fireEvent.click(screen.getByTestId('item-slow'));
    expect(screen.getByTestId('item-slow').getAttribute('aria-busy')).toBe('true');
    await act(async () => {
      resolveAction();
      await actionPromise;
    });
    // After settle, the menu dismisses entirely.
    await waitFor(() => {
      expect(screen.queryByTestId('menu')).toBeNull();
    });
  });

  it('dismiss closes the menu and clears resolved items', () => {
    function CloseHarness<T>({ state }: { state: PanelContextMenuState<T> }) {
      if (!state.position) return null;
      return (
        <div>
          <div data-testid="menu" data-status={state.status} />
          <button type="button" data-testid="close" onClick={state.dismiss}>
            close
          </button>
        </div>
      );
    }
    const registry = makeRegistry([{ kind: 'action', id: 'x', label: 'x', run: () => {} }]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <CloseHarness state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('menu')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('close'));
    expect(screen.queryByTestId('menu')).toBeNull();
  });

  it('per-item synchronous throw does NOT tear down the trigger', () => {
    const registry = makeRegistry([
      {
        kind: 'action',
        id: 'throws',
        label: 'Throws',
        run: () => {
          throw new Error('item exploded');
        },
      },
      { kind: 'action', id: 'after', label: 'After', run: () => {} },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fireContextMenu(screen.getByTestId('panel'));
    fireEvent.click(screen.getByTestId('item-throws'));
    // Trigger still works for the next right-click.
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('item-after')).toBeInTheDocument();
    errSpy.mockRestore();
  });

  it('pins ctx at click-time — action still receives original params after panel replacement', () => {
    let captured: ContextMenuCtx<HarnessParams> | null = null;
    const registry = makeRegistry([
      {
        kind: 'action',
        id: 'capture',
        label: 'Capture',
        run: (ctx) => {
          captured = ctx;
        },
      },
    ]);

    function PanelWithParams({ params }: { params: HarnessParams }) {
      return (
        <Panel data-testid="panel">
          <Panel.Body>body</Panel.Body>
          <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1" params={params}>
            {(state) => <HarnessChrome state={state} />}
          </Panel.ContextMenu>
        </Panel>
      );
    }

    const { rerender } = render(<PanelWithParams params={{ filename: 'main.tsx' }} />);
    fireContextMenu(screen.getByTestId('panel'));
    // Simulate a Phase-3-style panel replacement: params change before the
    // user clicks. The pinned ctx must reflect the click-time params.
    rerender(<PanelWithParams params={{ filename: 'OTHER.tsx' }} />);
    fireEvent.click(screen.getByTestId('item-capture'));
    expect(captured).toEqual({
      panelId: 'p1',
      toolId: 'editor',
      params: { filename: 'main.tsx' },
    });
  });

  it('does NOT open when a child has called event.preventDefault() on the native contextmenu', () => {
    const registry = makeRegistry([{ kind: 'action', id: 'open', label: 'Open', run: () => {} }]);

    function ToolBodyThatAbsorbs() {
      const ref = React.useRef<HTMLDivElement | null>(null);
      React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const handler = (e: MouseEvent) => {
          e.preventDefault();
        };
        el.addEventListener('contextmenu', handler);
        return () => {
          el.removeEventListener('contextmenu', handler);
        };
      }, []);
      return (
        <div ref={ref} data-testid="absorber">
          absorbs contextmenu
        </div>
      );
    }

    render(
      <Panel data-testid="panel">
        <Panel.Body>
          <ToolBodyThatAbsorbs />
        </Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );

    // contextmenu on the absorbing tool body bubbles, but with
    // defaultPrevented=true; the trigger seam respects this signal.
    fireEvent.contextMenu(screen.getByTestId('absorber'), { bubbles: true });
    expect(screen.queryByTestId('menu')).toBeNull();
  });

  it('merges items contributed at render time via usePanelContextMenu', () => {
    const registry = makeRegistry([
      { kind: 'action', id: 'desc', label: 'Descriptor', run: () => {} },
    ]);
    function ToolWithRuntimeItem() {
      const runtimeItems = React.useMemo<ContextMenuItem<HarnessParams>[]>(
        () => [{ kind: 'action', id: 'runtime', label: 'Runtime', run: () => {} }],
        [],
      );
      usePanelContextMenu(runtimeItems);
      return <div data-testid="tool-body">tool</div>;
    }

    render(
      <Panel data-testid="panel">
        <Panel.Body>
          <ToolWithRuntimeItem />
        </Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('item-desc')).toBeInTheDocument();
    expect(screen.getByTestId('item-runtime')).toBeInTheDocument();
  });

  it('handles a tool without a contextMenu (descriptor undefined) — runtime items still merge', () => {
    const registry = makeRegistry();
    function ToolWithRuntimeOnly() {
      const items = React.useMemo<ContextMenuItem<HarnessParams>[]>(
        () => [{ kind: 'action', id: 'only', label: 'Only', run: () => {} }],
        [],
      );
      usePanelContextMenu(items);
      return <div>tool</div>;
    }
    render(
      <Panel data-testid="panel">
        <Panel.Body>
          <ToolWithRuntimeOnly />
        </Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    expect(screen.getByTestId('item-only')).toBeInTheDocument();
  });

  it('disabled items are not invoked', () => {
    const onRun = vi.fn();
    const registry = makeRegistry([
      { kind: 'action', id: 'nope', label: 'Nope', disabled: true, run: onRun },
    ]);
    render(
      <Panel data-testid="panel">
        <Panel.Body>body</Panel.Body>
        <Panel.ContextMenu registry={registry} toolId="editor" panelId="p1">
          {(state) => <HarnessChrome state={state} />}
        </Panel.ContextMenu>
      </Panel>,
    );
    fireContextMenu(screen.getByTestId('panel'));
    fireEvent.click(screen.getByTestId('item-nope'));
    expect(onRun).not.toHaveBeenCalled();
  });
});

describe('usePanelContextMenu (no-op outside provider)', () => {
  it('does not throw when called outside a <Panel.ContextMenu> subtree', () => {
    function Plain() {
      const items = React.useMemo<ContextMenuItem<HarnessParams>[]>(
        () => [{ kind: 'action', id: 'x', label: 'x', run: () => {} }],
        [],
      );
      usePanelContextMenu(items);
      return <div data-testid="plain">plain</div>;
    }
    render(<Plain />);
    expect(screen.getByTestId('plain')).toBeInTheDocument();
  });
});
