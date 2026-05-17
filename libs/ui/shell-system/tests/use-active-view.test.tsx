import { describe, it, expect, vi } from 'vitest';
import { render, act, renderHook } from '@testing-library/react';
import * as React from 'react';

import { ActiveViewProvider, useActiveView } from '@/focus';
import type { DockviewApi } from 'dockview-react';

/**
 * Phase 1.3 unit tests for `useActiveView` + `<ActiveViewProvider>`.
 *
 * Focus-model: per the JSDoc on `useActiveView`, the provider bridges
 * dockview's `onDidActivePanelChange` event into `activeViewId`. Non-
 * dockview consumers drive the value via the imperative `setActiveView`
 * setter. jsdom is unreliable for `focusin`/`focusout` event-bubble
 * assertions (see pre-flight finding `jsdom-focus-event-reliability`) —
 * unit tests therefore exercise the STATE machine: a fake dockview API
 * for the bridge path, and direct `setActiveView` calls for the
 * imperative path. Real focus-event bubbling is covered by the e2e
 * Playwright route at `tests/e2e-app/src/routes/active-view.tsx`.
 */

interface FakePanel {
  id: string;
}

interface FakeDisposable {
  dispose: () => void;
}

/**
 * Minimal fake of `DockviewApi.onDidActivePanelChange` for tests.
 *
 * We only need the one method the provider subscribes to; the rest of
 * the surface is `unknown` to the production code. The cast at the
 * call site to `DockviewApi` is the same shape dockview-react would
 * hand us — we're feeding a structural subset.
 */
function createFakeDockviewApi(): {
  api: DockviewApi;
  fireActivePanelChange: (panel: FakePanel | undefined) => void;
  listenerCount: () => number;
  disposeCount: () => number;
} {
  const listeners = new Set<(panel: FakePanel | undefined) => void>();
  let disposeCount = 0;
  const onDidActivePanelChange = (listener: (panel: FakePanel | undefined) => void) => {
    listeners.add(listener);
    const disposable: FakeDisposable = {
      dispose: () => {
        if (listeners.delete(listener)) {
          disposeCount += 1;
        }
      },
    };
    return disposable;
  };
  return {
    // Cast — the provider only touches `onDidActivePanelChange`, and the
    // event payload structurally satisfies `IDockviewPanel | undefined`
    // (only `.id` is read).
    api: { onDidActivePanelChange } as unknown as DockviewApi,
    fireActivePanelChange: (panel) => {
      for (const l of listeners) l(panel);
    },
    listenerCount: () => listeners.size,
    disposeCount: () => disposeCount,
  };
}

describe('useActiveView — provider gate', () => {
  it('throws a descriptive error when called outside <ActiveViewProvider>', () => {
    // React logs the rendered-error to console.error; mute it so the
    // test output isn't drowned in noise. The throw assertion is the
    // load-bearing check.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(() => renderHook(() => useActiveView())).toThrow(
        /useActiveView must be used inside <ActiveViewProvider>/,
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('returns the context value when called inside the provider', () => {
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => <ActiveViewProvider>{children}</ActiveViewProvider>,
    });
    expect(result.current.activeViewId).toBe(null);
    expect(typeof result.current.setActiveView).toBe('function');
  });
});

describe('useActiveView — imperative setActiveView', () => {
  it('setActiveView(id) updates activeViewId; setActiveView(null) clears', () => {
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => <ActiveViewProvider>{children}</ActiveViewProvider>,
    });
    expect(result.current.activeViewId).toBe(null);

    act(() => {
      result.current.setActiveView('A');
    });
    expect(result.current.activeViewId).toBe('A');

    act(() => {
      result.current.setActiveView('B');
    });
    expect(result.current.activeViewId).toBe('B');

    act(() => {
      result.current.setActiveView(null);
    });
    expect(result.current.activeViewId).toBe(null);
  });

  it('setActiveView reference is stable across re-renders', () => {
    const { result, rerender } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => <ActiveViewProvider>{children}</ActiveViewProvider>,
    });
    const setterAtMount = result.current.setActiveView;

    act(() => {
      result.current.setActiveView('A');
    });
    rerender();
    expect(result.current.setActiveView).toBe(setterAtMount);

    act(() => {
      result.current.setActiveView('B');
    });
    rerender();
    expect(result.current.setActiveView).toBe(setterAtMount);
  });

  it('setActiveView dedupes — calling with the current value does not fire onActiveViewChange', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider onActiveViewChange={onChange}>{children}</ActiveViewProvider>
      ),
    });

    act(() => {
      result.current.setActiveView('A');
    });
    expect(onChange).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setActiveView('A');
    });
    // Still 1 — dedup at the writer.
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('useActiveView — dockview bridge', () => {
  it('subscribes to onDidActivePanelChange and updates activeViewId on panel activation', () => {
    const fake = createFakeDockviewApi();
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider dockviewApi={fake.api}>{children}</ActiveViewProvider>
      ),
    });
    expect(result.current.activeViewId).toBe(null);

    act(() => {
      fake.fireActivePanelChange({ id: 'editor.main' });
    });
    expect(result.current.activeViewId).toBe('editor.main');

    act(() => {
      fake.fireActivePanelChange({ id: 'editor.secondary' });
    });
    expect(result.current.activeViewId).toBe('editor.secondary');

    act(() => {
      fake.fireActivePanelChange(undefined);
    });
    expect(result.current.activeViewId).toBe(null);
  });

  it('disposes the dockview subscription on unmount', () => {
    const fake = createFakeDockviewApi();
    const { unmount } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider dockviewApi={fake.api}>{children}</ActiveViewProvider>
      ),
    });
    expect(fake.listenerCount()).toBe(1);

    unmount();
    expect(fake.listenerCount()).toBe(0);
    expect(fake.disposeCount()).toBe(1);
  });

  it('re-subscribes when the dockviewApi reference changes', () => {
    const fakeA = createFakeDockviewApi();
    const fakeB = createFakeDockviewApi();

    // renderHook's wrapper must accept only `{ children }`. Drive the
    // changing api through a state cell controlled at the test level —
    // a re-render after `setCurrentApi(fakeB.api)` swaps the prop.
    let currentApi: DockviewApi = fakeA.api;
    const setCurrentApi = (api: DockviewApi) => {
      currentApi = api;
    };

    const { result, rerender } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider dockviewApi={currentApi}>{children}</ActiveViewProvider>
      ),
    });
    expect(fakeA.listenerCount()).toBe(1);

    act(() => {
      fakeA.fireActivePanelChange({ id: 'from-A' });
    });
    expect(result.current.activeViewId).toBe('from-A');

    setCurrentApi(fakeB.api);
    rerender();
    expect(fakeA.listenerCount()).toBe(0);
    expect(fakeA.disposeCount()).toBe(1);
    expect(fakeB.listenerCount()).toBe(1);

    act(() => {
      fakeB.fireActivePanelChange({ id: 'from-B' });
    });
    expect(result.current.activeViewId).toBe('from-B');
  });

  it('StrictMode double-mount: install → cleanup → reinstall leaves exactly one active subscription', () => {
    const fake = createFakeDockviewApi();

    function Probe() {
      useActiveView();
      return null;
    }

    render(
      <React.StrictMode>
        <ActiveViewProvider dockviewApi={fake.api}>
          <Probe />
        </ActiveViewProvider>
      </React.StrictMode>,
    );

    // If strict-mode's double-invoke leaked a subscription, listenerCount
    // would be 2. Asserting exactly 1 locks the cleanup invariant.
    expect(fake.listenerCount()).toBe(1);
  });
});

describe('<ActiveViewProvider> — controlled / uncontrolled', () => {
  it('uncontrolled: defaultActiveViewId seeds the initial state', () => {
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider defaultActiveViewId="seeded">{children}</ActiveViewProvider>
      ),
    });
    expect(result.current.activeViewId).toBe('seeded');
  });

  it('uncontrolled: changing defaultActiveViewId after mount does NOT re-seed state', () => {
    let currentDefault: string | null = 'first';
    const { result, rerender } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider defaultActiveViewId={currentDefault}>{children}</ActiveViewProvider>
      ),
    });
    expect(result.current.activeViewId).toBe('first');

    currentDefault = 'second';
    rerender();
    // Initial value is captured once, by design.
    expect(result.current.activeViewId).toBe('first');
  });

  it('controlled: activeViewId prop wins; setActiveView still fires onActiveViewChange but does NOT mutate state', () => {
    const onChange = vi.fn();
    let parentValue: string | null = 'parent-A';

    function Wrapper({ children }: { children: React.ReactNode }) {
      return (
        <ActiveViewProvider activeViewId={parentValue} onActiveViewChange={onChange}>
          {children}
        </ActiveViewProvider>
      );
    }

    const { result, rerender } = renderHook(() => useActiveView(), { wrapper: Wrapper });
    expect(result.current.activeViewId).toBe('parent-A');

    act(() => {
      result.current.setActiveView('child-wants-B');
    });
    // onChange fires so the parent learns about the desired value...
    expect(onChange).toHaveBeenCalledWith('child-wants-B');
    // ...but the controlled prop still owns the read.
    expect(result.current.activeViewId).toBe('parent-A');

    parentValue = 'parent-B';
    rerender();
    expect(result.current.activeViewId).toBe('parent-B');
  });

  it('controlled + dockview bridge: dockview events fire onActiveViewChange (parent still owns the value)', () => {
    const fake = createFakeDockviewApi();
    const onChange = vi.fn();

    function Wrapper({ children }: { children: React.ReactNode }) {
      return (
        <ActiveViewProvider
          dockviewApi={fake.api}
          activeViewId="parent-pinned"
          onActiveViewChange={onChange}
        >
          {children}
        </ActiveViewProvider>
      );
    }

    const { result } = renderHook(() => useActiveView(), { wrapper: Wrapper });
    expect(result.current.activeViewId).toBe('parent-pinned');

    act(() => {
      fake.fireActivePanelChange({ id: 'dockview-says-X' });
    });
    expect(onChange).toHaveBeenCalledWith('dockview-says-X');
    // Read still goes through the controlled prop.
    expect(result.current.activeViewId).toBe('parent-pinned');
  });

  it('onActiveViewChange fires on every change in uncontrolled mode', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useActiveView(), {
      wrapper: ({ children }) => (
        <ActiveViewProvider onActiveViewChange={onChange}>{children}</ActiveViewProvider>
      ),
    });

    act(() => {
      result.current.setActiveView('A');
    });
    act(() => {
      result.current.setActiveView('B');
    });
    act(() => {
      result.current.setActiveView(null);
    });
    expect(onChange).toHaveBeenNthCalledWith(1, 'A');
    expect(onChange).toHaveBeenNthCalledWith(2, 'B');
    expect(onChange).toHaveBeenNthCalledWith(3, null);
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});
