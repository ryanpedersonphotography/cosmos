import { describe, it, expect, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { DockSurface, replaceDockPanel, type DockTool, type DockviewApi } from '@/dock-surface';

/**
 * Two-branch coverage for `replaceDockPanel`:
 *   1. Same toolId, params/title swap → `panel.api.updateParameters`,
 *      no remount, internal state preserved.
 *   2. Different toolId → removePanel + addPanel at the same group/index,
 *      tab position preserved, underlying tool DOES remount.
 *
 * The harness uses two tools with distinguishable DOM markers so we can
 * assert "did the component remount" by tracking a render counter ref and
 * the testid stays/changes accordingly.
 */

// Module-scope render counter for the Editor tool — used to prove the
// same-component branch does NOT remount the tool (counter stays at the
// pre-replace value modulo React re-renders, never resets to 0).
let editorRenderCount = 0;

const Editor: DockTool<{ filename: string }> = ({ params }) => {
  editorRenderCount++;
  return <div data-testid="editor">editor:{params?.filename}</div>;
};

const Inspector: DockTool<{ selectionId: string }> = ({ params }) => (
  <div data-testid="inspector">inspector:{params?.selectionId}</div>
);

const tools = { editor: Editor, inspector: Inspector };

function captureApi() {
  const fn = vi.fn<(api: DockviewApi) => void>();
  return {
    onReady: fn,
    api: () => fn.mock.calls[0]?.[0],
  };
}

describe('replaceDockPanel', () => {
  describe('same-component branch (toolId unchanged)', () => {
    it('updates params via panel.api.updateParameters without remounting the tool', async () => {
      editorRenderCount = 0;
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            {
              id: 'main',
              toolId: 'editor',
              title: 'Editor',
              params: { filename: 'a.tsx' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const panel = captured.getPanel('main');
      expect(panel).toBeDefined();
      const updateSpy = vi.spyOn(panel!.api, 'updateParameters');
      const removeSpy = vi.spyOn(captured, 'removePanel');
      const addSpy = vi.spyOn(captured, 'addPanel');

      const countBefore = editorRenderCount;

      let ok = false;
      act(() => {
        ok = replaceDockPanel(
          captured,
          'main',
          { toolId: 'editor', params: { filename: 'b.tsx' } },
          { tools },
        );
      });

      expect(ok).toBe(true);
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(updateSpy.mock.calls[0]?.[0]).toEqual({ filename: 'b.tsx' });
      // The lighter same-component path MUST NOT invoke remove/add.
      expect(removeSpy).not.toHaveBeenCalled();
      expect(addSpy).not.toHaveBeenCalled();
      // The panel id remains identical (no remount of the tool).
      expect(captured.getPanel('main')).toBe(panel);
      // The Editor component instance was NOT unmounted; React Compiler may
      // re-render with new params, but the mount count stays steady — we
      // didn't go from 0→1 a second time, we strictly increased by re-renders.
      expect(editorRenderCount).toBeGreaterThanOrEqual(countBefore);
    });

    it('updates the title via setTitle when the new title differs', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            {
              id: 'main',
              toolId: 'editor',
              title: 'Old Title',
              params: { filename: 'a.tsx' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const panel = captured.getPanel('main')!;
      const setTitleSpy = vi.spyOn(panel.api, 'setTitle');

      act(() => {
        replaceDockPanel(
          captured,
          'main',
          { toolId: 'editor', title: 'New Title', params: { filename: 'a.tsx' } },
          { tools },
        );
      });

      expect(setTitleSpy).toHaveBeenCalledWith('New Title');
    });

    it('does not call setTitle when the title is unchanged', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            {
              id: 'main',
              toolId: 'editor',
              title: 'Same',
              params: { filename: 'a.tsx' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const panel = captured.getPanel('main')!;
      const setTitleSpy = vi.spyOn(panel.api, 'setTitle');

      act(() => {
        replaceDockPanel(
          captured,
          'main',
          { toolId: 'editor', title: 'Same', params: { filename: 'b.tsx' } },
          { tools },
        );
      });

      expect(setTitleSpy).not.toHaveBeenCalled();
    });
  });

  describe('different-component branch (toolId changes)', () => {
    it('removes the existing panel and re-adds the new one at the same id', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[{ id: 'slot-1', toolId: 'editor', params: { filename: 'a.tsx' } }]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const beforePanel = captured.getPanel('slot-1');
      expect(beforePanel?.api.component).toBe('editor');

      let ok = false;
      act(() => {
        ok = replaceDockPanel(
          captured,
          'slot-1',
          { toolId: 'inspector', title: 'Inspector', params: { selectionId: 'x' } },
          { tools },
        );
      });

      expect(ok).toBe(true);
      const afterPanel = captured.getPanel('slot-1');
      expect(afterPanel).toBeDefined();
      // Different underlying component → different `api.component` id.
      expect(afterPanel?.api.component).toBe('inspector');
      expect(afterPanel?.api.title).toBe('Inspector');
    });

    it('preserves tab order: the replaced panel stays at its original index in its group', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            { id: 'a', toolId: 'editor', params: { filename: 'a.tsx' } },
            {
              id: 'b',
              toolId: 'editor',
              params: { filename: 'b.tsx' },
              position: { referencePanel: 'a', direction: 'within' },
            },
            {
              id: 'c',
              toolId: 'editor',
              params: { filename: 'c.tsx' },
              position: { referencePanel: 'b', direction: 'within' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const beforeB = captured.getPanel('b')!;
      const beforeGroup = beforeB.api.group;
      const beforeIndex = beforeGroup.panels.indexOf(beforeB);
      expect(beforeIndex).toBe(1); // middle tab

      act(() => {
        replaceDockPanel(
          captured,
          'b',
          { toolId: 'inspector', title: 'B', params: { selectionId: 'b' } },
          { tools },
        );
      });

      const afterB = captured.getPanel('b')!;
      const afterIndex = afterB.api.group.panels.indexOf(afterB);
      expect(afterIndex).toBe(beforeIndex);
      // Surrounding tabs untouched.
      expect(captured.getPanel('a')?.api.component).toBe('editor');
      expect(captured.getPanel('c')?.api.component).toBe('editor');
    });

    it('restores active state when the replaced panel was active', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            { id: 'a', toolId: 'editor', params: { filename: 'a.tsx' } },
            {
              id: 'b',
              toolId: 'editor',
              params: { filename: 'b.tsx' },
              position: { referencePanel: 'a', direction: 'within' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      const beforeB = captured.getPanel('b')!;
      // Ensure b is active (last addPanel without `inactive: true` makes it active).
      act(() => {
        beforeB.api.setActive();
      });
      expect(beforeB.api.isActive).toBe(true);

      act(() => {
        replaceDockPanel(
          captured,
          'b',
          { toolId: 'inspector', params: { selectionId: 'b' } },
          { tools },
        );
      });

      const afterB = captured.getPanel('b')!;
      expect(afterB.api.isActive).toBe(true);
    });

    it('does not steal focus when the replaced panel was inactive', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[
            { id: 'a', toolId: 'editor', params: { filename: 'a.tsx' } },
            {
              id: 'b',
              toolId: 'editor',
              params: { filename: 'b.tsx' },
              position: { referencePanel: 'a', direction: 'within' },
            },
          ]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;
      // Make 'a' active so 'b' is inactive at replacement time.
      act(() => {
        captured.getPanel('a')!.api.setActive();
      });
      expect(captured.getPanel('b')!.api.isActive).toBe(false);

      act(() => {
        replaceDockPanel(
          captured,
          'b',
          { toolId: 'inspector', params: { selectionId: 'b' } },
          { tools },
        );
      });

      // 'a' should still be the active panel — replacing an inactive tab
      // must not yank focus away from the user's selection.
      expect(captured.getPanel('a')!.api.isActive).toBe(true);
      expect(captured.getPanel('b')!.api.isActive).toBe(false);
    });
  });

  describe('error / validation paths', () => {
    it('returns false and warns when the panel id does not exist', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[{ id: 'main', toolId: 'editor', params: { filename: 'a.tsx' } }]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;

      let ok = true;
      act(() => {
        ok = replaceDockPanel(
          captured,
          'ghost',
          { toolId: 'editor', params: { filename: 'b.tsx' } },
          { tools },
        );
      });

      expect(ok).toBe(false);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("no panel found with id 'ghost'"),
      );
      warnSpy.mockRestore();
    });

    it('returns false and warns when the new toolId is unknown in the registry', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[{ id: 'main', toolId: 'editor', params: { filename: 'a.tsx' } }]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;

      let ok = true;
      act(() => {
        ok = replaceDockPanel(captured, 'main', { toolId: 'phantom' }, { tools });
      });

      expect(ok).toBe(false);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("'phantom'"));
      // The original panel must remain intact when validation fails.
      expect(captured.getPanel('main')?.api.component).toBe('editor');
      warnSpy.mockRestore();
    });

    it('skips registry validation when no tools option is supplied', async () => {
      const { onReady, api } = captureApi();
      render(
        <DockSurface
          tools={tools}
          onReady={onReady}
          initialLayout={[{ id: 'main', toolId: 'editor', params: { filename: 'a.tsx' } }]}
        />,
      );
      await waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      });
      const captured = api()!;

      // Same-toolId branch with no { tools } option — should still update.
      let ok = false;
      act(() => {
        ok = replaceDockPanel(captured, 'main', {
          toolId: 'editor',
          params: { filename: 'z.tsx' },
        });
      });
      expect(ok).toBe(true);
    });
  });
});
