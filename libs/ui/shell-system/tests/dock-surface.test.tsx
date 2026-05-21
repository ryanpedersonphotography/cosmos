import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import {
  DockSurface,
  addDockPanel,
  type DockTool,
  type DockviewApi,
  type DockviewTheme,
} from '@/dock-surface';

const FileTree: DockTool<{ rootPath: string }> = ({ params }) => (
  <div data-testid="file-tree">tree:{params?.rootPath}</div>
);

const Inspector: DockTool<{ selectionId: string }> = ({ params }) => (
  <div data-testid="inspector">insp:{params?.selectionId}</div>
);

const tools = { 'file-tree': FileTree, inspector: Inspector };

describe('DockSurface', () => {
  it('renders a wrapper div with shell-dock-surface + shell-dockview-theme classes', () => {
    const { container } = render(<DockSurface tools={tools} />);
    const wrapper = container.querySelector('.shell-dock-surface');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveClass('shell-dockview-theme');
  });

  it('passes through additional className without dropping shell classes', () => {
    const { container } = render(<DockSurface tools={tools} className="my-extra-class" />);
    const wrapper = container.querySelector('.shell-dock-surface');
    expect(wrapper).toHaveClass('shell-dock-surface');
    expect(wrapper).toHaveClass('shell-dockview-theme');
    expect(wrapper).toHaveClass('my-extra-class');
  });

  it('omits shell-dockview-theme when dockviewTokenBridge={false}', () => {
    const { container } = render(<DockSurface tools={tools} dockviewTokenBridge={false} />);
    const wrapper = container.querySelector('.shell-dock-surface');
    expect(wrapper).not.toBeNull();
    expect(wrapper).not.toHaveClass('shell-dockview-theme');
  });

  it('keeps shell-dockview-theme when dockviewTokenBridge is unset (default true)', () => {
    const { container } = render(<DockSurface tools={tools} />);
    expect(container.querySelector('.shell-dock-surface')).toHaveClass('shell-dockview-theme');
  });

  it('forwards dockviewTheme to DockView so the theme className lands in the DOM', async () => {
    const onReady = vi.fn();
    // Hand-built theme — does not depend on a built-in theme name surviving a
    // future dockview-react bump. Imports DockviewTheme from our re-export so
    // this test also exercises that line.
    const customTheme = {
      name: 'shell-test',
      className: 'dockview-theme-shell-test',
    } satisfies DockviewTheme;
    const { container } = render(
      <DockSurface
        tools={tools}
        dockviewTheme={customTheme}
        dockviewTokenBridge={false}
        onReady={onReady}
      />,
    );
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    // Pass-through proof: if the wrapper forgot to pipe `dockviewTheme` into
    // `<DockviewReact theme={…}>`, this className would never appear.
    expect(container.querySelector('.dockview-theme-shell-test')).not.toBeNull();
    expect(container.querySelector('.shell-dock-surface')).not.toHaveClass('shell-dockview-theme');
  });

  it('invokes onReady with the DockviewApi once mounted', async () => {
    const onReady = vi.fn<(api: DockviewApi) => void>();
    render(<DockSurface tools={tools} onReady={onReady} />);
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const api = onReady.mock.calls[0]?.[0];
    expect(api).toBeDefined();
    expect(typeof api?.addPanel).toBe('function');
  });

  it('applies the initialLayout via api.addPanel after the API is ready', async () => {
    const onReady = vi.fn();
    render(
      <DockSurface
        tools={tools}
        onReady={onReady}
        initialLayout={[
          {
            id: 'tree',
            toolId: 'file-tree',
            title: 'Files',
            params: { rootPath: '/' },
          },
          {
            id: 'insp',
            toolId: 'inspector',
            title: 'Inspector',
            params: { selectionId: 'root' },
            position: { referencePanel: 'tree', direction: 'right' },
          },
        ]}
      />,
    );
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const api = onReady.mock.calls[0]?.[0] as DockviewApi | undefined;
    expect(api).toBeDefined();
    // Each spec corresponds to a panel in the API after onReady fires.
    expect(api?.getPanel('tree')).toBeDefined();
    expect(api?.getPanel('insp')).toBeDefined();
  });

  it('addDockPanel imperatively adds a DockPanelSpec without remounting', async () => {
    const onReady = vi.fn();
    render(<DockSurface tools={tools} onReady={onReady} />);
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const api = onReady.mock.calls[0]?.[0] as DockviewApi | undefined;
    expect(api).toBeDefined();
    let added = false;
    act(() => {
      added = addDockPanel(
        api!,
        { id: 'runtime-tree', toolId: 'file-tree', title: 'Runtime Tree' },
        { tools },
      );
    });
    expect(added).toBe(true);
    expect(api?.getPanel('runtime-tree')).toBeDefined();
  });

  it('addDockPanel rejects unknown toolIds when a tools registry is supplied', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onReady = vi.fn();
    render(<DockSurface tools={tools} onReady={onReady} />);
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const api = onReady.mock.calls[0]?.[0] as DockviewApi | undefined;
    const added = addDockPanel(api!, { id: 'ghost-panel', toolId: 'ghost' }, { tools });
    expect(added).toBe(false);
    expect(api?.getPanel('ghost-panel')).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("unknown toolId 'ghost'"));
    warnSpy.mockRestore();
  });

  it('forwards arbitrary div attributes to the wrapper', () => {
    const { container } = render(
      <DockSurface tools={tools} data-testid="dock" aria-label="Workspace" />,
    );
    const wrapper = container.querySelector('[data-testid="dock"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveAttribute('aria-label', 'Workspace');
  });

  it('renders without a tools entry gracefully (empty registry)', () => {
    const { container } = render(<DockSurface tools={{}} />);
    expect(container.querySelector('.shell-dock-surface')).not.toBeNull();
  });

  describe('unknown toolId handling', () => {
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('tool with no-params shape + panel without params mounts without crashing', async () => {
      const Note: DockTool = () => <div data-testid="note">note</div>;
      const onReady = vi.fn();
      render(
        <DockSurface
          tools={{ note: Note }}
          initialLayout={[{ id: 'n1', toolId: 'note' }]}
          onReady={onReady}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const api = onReady.mock.calls[0]?.[0] as DockviewApi | undefined;
      expect(api?.getPanel('n1')).toBeDefined();
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('unknown toolId logs exactly one warn and skips api.addPanel', async () => {
      const onReady = vi.fn();
      render(
        <DockSurface
          tools={tools}
          initialLayout={[{ id: 'ghost-panel', toolId: 'ghost' }]}
          onReady={onReady}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const api = onReady.mock.calls[0]?.[0] as DockviewApi | undefined;
      expect(api?.getPanel('ghost-panel')).toBeUndefined();
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0]?.[0]).toMatch(/ghost/);
    });

    it('multiple panels with the same unknown toolId still log only one warn', async () => {
      const onReady = vi.fn();
      render(
        <DockSurface
          tools={tools}
          initialLayout={[
            { id: 'g1', toolId: 'ghost' },
            { id: 'g2', toolId: 'ghost' },
          ]}
          onReady={onReady}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });
  });
});
