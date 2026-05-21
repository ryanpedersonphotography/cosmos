import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { Shell, useMode } from '@/shell';
import type { ModeConfig } from '@/types/layout';

function ActiveModeReporter() {
  const { activeMode } = useMode();
  return <span data-testid="active-mode">{activeMode ?? '(none)'}</span>;
}

function ModeSwitcher({ to }: { to: string }) {
  const { setActiveMode } = useMode();
  return (
    <button
      type="button"
      onClick={() => {
        setActiveMode(to);
      }}
    >
      go-{to}
    </button>
  );
}

describe('Shell — modes', () => {
  it('seeds activeMode from defaultActiveMode and fires that mode onEnter on mount', () => {
    const onEnter = vi.fn();
    const modes: Record<string, ModeConfig> = {
      code: { onEnter },
    };
    render(
      <Shell modes={modes} defaultActiveMode="code">
        <Shell.Center>
          <ActiveModeReporter />
        </Shell.Center>
      </Shell>,
    );
    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it('fires prev.onExit then next.onEnter in order on mode change', () => {
    const order: string[] = [];
    const modes: Record<string, ModeConfig> = {
      code: {
        onEnter: () => order.push('code:enter'),
        onExit: () => order.push('code:exit'),
      },
      focus: {
        onEnter: () => order.push('focus:enter'),
        onExit: () => order.push('focus:exit'),
      },
    };
    const { getByText } = render(
      <Shell modes={modes} defaultActiveMode="code">
        <Shell.Center>
          <ModeSwitcher to="focus" />
        </Shell.Center>
      </Shell>,
    );
    expect(order).toEqual(['code:enter']);
    void act(() => fireEvent.click(getByText('go-focus')));
    expect(order).toEqual(['code:enter', 'code:exit', 'focus:enter']);
  });

  it('useMode().actions returns the active mode actions registry', () => {
    const start = vi.fn();
    const reset = vi.fn();
    const modes: Record<string, ModeConfig> = {
      pomodoro: { actions: { start, reset } },
    };
    function StartBtn() {
      const { actions } = useMode();
      return (
        <button type="button" onClick={() => actions.start?.()}>
          fire
        </button>
      );
    }
    const { getByText } = render(
      <Shell modes={modes} defaultActiveMode="pomodoro">
        <Shell.Center>
          <StartBtn />
        </Shell.Center>
      </Shell>,
    );
    void act(() => fireEvent.click(getByText('fire')));
    expect(start).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();
  });

  it('controlled activeMode: setActiveMode emits onActiveModeChange without touching internal state', () => {
    const onActiveModeChange = vi.fn();
    const modes: Record<string, ModeConfig> = { a: {}, b: {} };
    const { getByText, getByTestId } = render(
      <Shell modes={modes} activeMode="a" onActiveModeChange={onActiveModeChange}>
        <Shell.Center>
          <ActiveModeReporter />
          <ModeSwitcher to="b" />
        </Shell.Center>
      </Shell>,
    );
    expect(getByTestId('active-mode').textContent).toBe('a');
    void act(() => fireEvent.click(getByText('go-b')));
    expect(onActiveModeChange).toHaveBeenCalledWith('b');
    // Controlled — internal state did not flip; consumer must mirror via prop.
    expect(getByTestId('active-mode').textContent).toBe('a');
  });

  it('warns once in dev when activeMode references an unknown mode id', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const modes: Record<string, ModeConfig> = { code: {} };
    render(
      <Shell modes={modes} activeMode="ghost" onActiveModeChange={() => {}}>
        <Shell.Center>
          <ActiveModeReporter />
        </Shell.Center>
      </Shell>,
    );
    const calls = warnSpy.mock.calls
      .map((c) => String(c[0] ?? ''))
      .filter((m) => m.includes("activeMode 'ghost'"));
    expect(calls.length).toBeGreaterThanOrEqual(1);
    warnSpy.mockRestore();
  });

  it('useMode outside a Shell returns a safe no-op shape', () => {
    function Standalone() {
      const { activeMode, actions } = useMode();
      return (
        <span data-testid="standalone">
          {activeMode ?? '(none)'}:{Object.keys(actions).length}
        </span>
      );
    }
    const { getByTestId } = render(<Standalone />);
    expect(getByTestId('standalone').textContent).toBe('(none):0');
  });
});
