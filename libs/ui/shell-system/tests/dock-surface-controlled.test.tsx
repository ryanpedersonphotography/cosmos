import { describe, it, expect, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { DockSurface, type DockTool, type DockviewApi } from '@/dock-surface';
import type { SerializedDockLayout } from '@/types/layout';

const Note: DockTool = () => <div data-testid="note">note</div>;
const tools = { note: Note };

function captureApi() {
  const fn = vi.fn<(api: DockviewApi) => void>();
  return {
    onReady: fn,
    api: () => fn.mock.calls[0]?.[0],
  };
}

/**
 * Generate a real dockview layout snapshot by mounting once with
 * `initialLayout`, capturing `api.toJSON()`, then unmounting. This is the
 * only way to produce a structurally-valid snapshot without hand-rolling
 * dockview-core's internal `grid`/`panels` shape.
 */
async function captureSnapshot(spec = { id: 'seed', toolId: 'note' }) {
  const { onReady, api } = captureApi();
  const { unmount } = render(
    <DockSurface tools={tools} initialLayout={[spec]} onReady={onReady} />,
  );
  await waitFor(() => {
    expect(onReady).toHaveBeenCalledTimes(1);
  });
  const snapshot = api()!.toJSON();
  unmount();
  return snapshot;
}

describe('DockSurface — controlled `layout`', () => {
  it('applies `layout` via api.fromJSON on ready and ignores initialLayout', async () => {
    const snapshot = await captureSnapshot({ id: 'seed', toolId: 'note' });
    const { onReady, api } = captureApi();
    render(
      <DockSurface
        tools={tools}
        layout={snapshot}
        // initialLayout MUST be ignored when layout is set:
        initialLayout={[{ id: 'should-not-render', toolId: 'note' }]}
        onReady={onReady}
      />,
    );
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    expect(api()?.getPanel('seed')).toBeDefined();
    expect(api()?.getPanel('should-not-render')).toBeUndefined();
  });

  it('subscribes to onDidLayoutChange and emits onLayoutChange snapshots', async () => {
    const onLayoutChange = vi.fn<(layout: SerializedDockLayout) => void>();
    const { onReady, api } = captureApi();
    render(
      <DockSurface
        tools={tools}
        initialLayout={[{ id: 'n1', toolId: 'note' }]}
        onLayoutChange={onLayoutChange}
        onReady={onReady}
      />,
    );
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const captured = api();
    expect(captured).toBeDefined();
    // The async wrapper schedules a microtask flush so React commits the
    // Dockview API mutation before the next waitFor assertion. The body is
    // imperative — addPanel is sync — so there's no inner await.
    // eslint-disable-next-line @typescript-eslint/require-await
    await act(async () => {
      captured?.addPanel({ id: 'n2', component: 'note', title: 'n2' });
    });
    await waitFor(() => {
      expect(onLayoutChange).toHaveBeenCalled();
    });
    const lastSnap = onLayoutChange.mock.calls.at(-1)?.[0];
    expect(lastSnap).toBeDefined();
    expect(typeof lastSnap).toBe('object');
  });

  it('does not re-apply the same `layout` reference (no infinite echo)', async () => {
    const snapshot = await captureSnapshot({ id: 'seed', toolId: 'note' });
    const { onReady, api } = captureApi();
    const { rerender } = render(<DockSurface tools={tools} layout={snapshot} onReady={onReady} />);
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const fromJSONSpy = vi.spyOn(api()!, 'fromJSON');
    rerender(<DockSurface tools={tools} layout={snapshot} onReady={onReady} />);
    await new Promise((r) => setTimeout(r, 0));
    expect(fromJSONSpy).not.toHaveBeenCalled();
  });

  it('does not re-apply a structurally-equal layout passed as a fresh object', async () => {
    // The common consumer pattern is `onLayoutChange={(l) => setLayout(l)}`
    // where every emission is a fresh object reference. Reference-equality
    // dedup would loop forever; structural (JSON) dedup must break the cycle.
    const snapshot = await captureSnapshot({ id: 'seed', toolId: 'note' });
    const { onReady, api } = captureApi();
    const { rerender } = render(<DockSurface tools={tools} layout={snapshot} onReady={onReady} />);
    await waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(1);
    });
    const fromJSONSpy = vi.spyOn(api()!, 'fromJSON');
    const echo = JSON.parse(JSON.stringify(snapshot));
    rerender(<DockSurface tools={tools} layout={echo} onReady={onReady} />);
    await new Promise((r) => setTimeout(r, 0));
    expect(fromJSONSpy).not.toHaveBeenCalled();
  });
});
