import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import * as React from 'react';

import { CommandContributor, CommandRegistryProvider, type CommandDescriptor } from '@/commands';
import { useKeybinding } from '@/keybindings';
import { matchKeyEvent } from '@/keybindings/match-event';
import { parseKeyString, resetIsMacCacheForTesting } from '@/keybindings/parse-key';

/**
 * Stub `navigator.platform` for the duration of a single test. Restores
 * the original on teardown. Also resets the parse-key isMac cache so the
 * next call re-reads the stubbed value.
 */
function stubPlatform(value: string): () => void {
  const original = Object.getOwnPropertyDescriptor(window.navigator, 'platform');
  Object.defineProperty(window.navigator, 'platform', {
    value,
    configurable: true,
  });
  resetIsMacCacheForTesting();
  return () => {
    if (original) {
      Object.defineProperty(window.navigator, 'platform', original);
    } else {
      delete (window.navigator as { platform?: string }).platform;
    }
    resetIsMacCacheForTesting();
  };
}

function dispatchKeydown(init: KeyboardEventInit): KeyboardEvent {
  const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  window.dispatchEvent(ev);
  return ev;
}

describe('parseKeyString — modifier vocabulary + key normalization', () => {
  let restore: (() => void) | null = null;
  afterEach(() => {
    restore?.();
    restore = null;
  });

  it('parses Cmd+Shift+P to meta+shift+p on macOS', () => {
    restore = stubPlatform('MacIntel');
    expect(parseKeyString('Cmd+Shift+P')).toEqual({
      key: 'p',
      meta: true,
      ctrl: false,
      alt: false,
      shift: true,
    });
  });

  it('parses Cmd+S to ctrl+s on Win/Linux (platform-conditional)', () => {
    restore = stubPlatform('Win32');
    expect(parseKeyString('Cmd+S')).toEqual({
      key: 's',
      meta: false,
      ctrl: true,
      alt: false,
      shift: false,
    });
  });

  it('parses Ctrl+S unconditionally to ctrl+s on any platform', () => {
    restore = stubPlatform('MacIntel');
    expect(parseKeyString('Ctrl+S').ctrl).toBe(true);
    expect(parseKeyString('Ctrl+S').meta).toBe(false);
  });

  it("parses 'Escape' to { key: 'escape', no modifiers }", () => {
    restore = stubPlatform('MacIntel');
    expect(parseKeyString('Escape')).toEqual({
      key: 'escape',
      meta: false,
      ctrl: false,
      alt: false,
      shift: false,
    });
  });

  it('accepts Option/Opt as aliases for Alt and treats meta/super as raw meta', () => {
    restore = stubPlatform('MacIntel');
    expect(parseKeyString('Option+F').alt).toBe(true);
    expect(parseKeyString('Opt+F').alt).toBe(true);
    expect(parseKeyString('Meta+F').meta).toBe(true);
    expect(parseKeyString('Super+F').meta).toBe(true);
  });

  it('throws on empty token, no non-modifier key, or multiple non-modifier keys', () => {
    restore = stubPlatform('MacIntel');
    expect(() => parseKeyString('Cmd++S')).toThrow(/empty token/);
    expect(() => parseKeyString('Cmd+Shift')).toThrow(/no non-modifier key/);
    expect(() => parseKeyString('A+B')).toThrow(/multiple non-modifier keys/);
  });
});

describe('matchKeyEvent — strict modifier comparison', () => {
  it('matches when every modifier and key align', () => {
    const match = { key: 's', meta: true, ctrl: false, alt: false, shift: false };
    const ev = new KeyboardEvent('keydown', { key: 's', metaKey: true });
    expect(matchKeyEvent(match, ev)).toBe(true);
  });

  it('rejects when a modifier the event has is absent from the match (avoid Cmd+S firing on Cmd+Shift+S)', () => {
    const match = { key: 's', meta: true, ctrl: false, alt: false, shift: false };
    const ev = new KeyboardEvent('keydown', { key: 's', metaKey: true, shiftKey: true });
    expect(matchKeyEvent(match, ev)).toBe(false);
  });

  it('compares key case-insensitively', () => {
    const match = { key: 's', meta: false, ctrl: false, alt: false, shift: false };
    expect(matchKeyEvent(match, new KeyboardEvent('keydown', { key: 'S' }))).toBe(true);
    expect(matchKeyEvent(match, new KeyboardEvent('keydown', { key: 's' }))).toBe(true);
  });
});

describe('useKeybinding — dispatch + cleanup', () => {
  let restore: (() => void) | null = null;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    restore?.();
    restore = null;
    consoleWarnSpy.mockRestore();
  });

  it('invokes the registered command on a matching keydown (Cmd+S on macOS)', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const save: CommandDescriptor = { id: 'editor.save', title: 'Save', run };

    function App() {
      useKeybinding({ key: 'Cmd+S', command: 'editor.save' });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={save} />
        <App />
      </CommandRegistryProvider>,
    );

    act(() => {
      dispatchKeydown({ key: 's', metaKey: true });
    });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('platform-conditional: Cmd on Win/Linux resolves to ctrl, not meta', () => {
    restore = stubPlatform('Win32');
    const run = vi.fn();
    const save: CommandDescriptor = { id: 'editor.save', title: 'Save', run };

    function App() {
      useKeybinding({ key: 'Cmd+S', command: 'editor.save' });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={save} />
        <App />
      </CommandRegistryProvider>,
    );

    // metaKey press should NOT match on Win/Linux
    act(() => {
      dispatchKeydown({ key: 's', metaKey: true });
    });
    expect(run).not.toHaveBeenCalled();

    // ctrlKey press SHOULD match
    act(() => {
      dispatchKeydown({ key: 's', ctrlKey: true });
    });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('when() gating: false skips dispatch AND leaves event unmolested; true dispatches', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'x.cmd', title: 'X', run };
    let gateValue = false;

    function App() {
      useKeybinding({ key: 'Escape', command: 'x.cmd', when: () => gateValue });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={cmd} />
        <App />
      </CommandRegistryProvider>,
    );

    let ev: KeyboardEvent;
    act(() => {
      ev = dispatchKeydown({ key: 'Escape' });
    });
    expect(run).not.toHaveBeenCalled();
    // Gated-out path leaves the event unmolested per JSDoc contract
    expect(ev!.defaultPrevented).toBe(false);

    gateValue = true;
    act(() => {
      ev = dispatchKeydown({ key: 'Escape' });
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(ev!.defaultPrevented).toBe(true);
  });

  it('command-not-found: warn in dev, do NOT throw, keydown pipeline survives', () => {
    restore = stubPlatform('MacIntel');

    function App() {
      useKeybinding({ key: 'Cmd+K', command: 'does.not.exist' });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <App />
      </CommandRegistryProvider>,
    );

    expect(() => {
      act(() => {
        dispatchKeydown({ key: 'k', metaKey: true });
      });
    }).not.toThrow();
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining("dispatch of 'does.not.exist' failed"),
    );
  });

  it('listener cleanup on unmount: keydown post-unmount does NOT invoke run', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'c', title: 'C', run };

    function App() {
      useKeybinding({ key: 'Cmd+J', command: 'c' });
      return null;
    }

    const { unmount } = render(
      <CommandRegistryProvider>
        <CommandContributor command={cmd} />
        <App />
      </CommandRegistryProvider>,
    );

    unmount();
    act(() => {
      dispatchKeydown({ key: 'j', metaKey: true });
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('React 19 StrictMode double-mount: install→cleanup→reinstall leaves exactly one active listener', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'sm.cmd', title: 'SM', run };

    function App() {
      useKeybinding({ key: 'Cmd+M', command: 'sm.cmd' });
      return null;
    }

    render(
      <React.StrictMode>
        <CommandRegistryProvider>
          <CommandContributor command={cmd} />
          <App />
        </CommandRegistryProvider>
      </React.StrictMode>,
    );

    act(() => {
      dispatchKeydown({ key: 'm', metaKey: true });
    });
    // If strict-mode's double-invoke leaked a listener, run would be
    // called twice. Asserting exactly-once locks the invariant.
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('multiple bindings on the same key: both fire; gating one leaves the other firing', () => {
    restore = stubPlatform('MacIntel');
    const runA = vi.fn();
    const runB = vi.fn();
    const a: CommandDescriptor = { id: 'a', title: 'A', run: runA };
    const b: CommandDescriptor = { id: 'b', title: 'B', run: runB };

    let gateA = true;

    function App() {
      useKeybinding({ key: 'Escape', command: 'a', when: () => gateA });
      useKeybinding({ key: 'Escape', command: 'b' });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={a} />
        <CommandContributor command={b} />
        <App />
      </CommandRegistryProvider>,
    );

    act(() => {
      dispatchKeydown({ key: 'Escape' });
    });
    expect(runA).toHaveBeenCalledTimes(1);
    expect(runB).toHaveBeenCalledTimes(1);

    gateA = false;
    act(() => {
      dispatchKeydown({ key: 'Escape' });
    });
    // A is gated out this round; B still fires.
    expect(runA).toHaveBeenCalledTimes(1);
    expect(runB).toHaveBeenCalledTimes(2);
  });

  it('preventDefault + stopPropagation called on match; not called on non-match', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'pd', title: 'PD', run };

    function App() {
      useKeybinding({ key: 'Cmd+P', command: 'pd' });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={cmd} />
        <App />
      </CommandRegistryProvider>,
    );

    // Match path consumes the event.
    let matchEv: KeyboardEvent;
    act(() => {
      matchEv = dispatchKeydown({ key: 'p', metaKey: true });
    });
    expect(matchEv!.defaultPrevented).toBe(true);

    // Non-match leaves the event alone.
    let nonMatchEv: KeyboardEvent;
    act(() => {
      nonMatchEv = dispatchKeydown({ key: 'q', metaKey: true });
    });
    expect(nonMatchEv!.defaultPrevented).toBe(false);
  });

  it('preventDefault: false dispatches the command without consuming the event', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'observe', title: 'Observe', run };

    function App() {
      useKeybinding({ key: 'Escape', command: 'observe', preventDefault: false });
      return null;
    }

    render(
      <CommandRegistryProvider>
        <CommandContributor command={cmd} />
        <App />
      </CommandRegistryProvider>,
    );

    let ev: KeyboardEvent;
    act(() => {
      ev = dispatchKeydown({ key: 'Escape' });
    });
    // Command still dispatches on match.
    expect(run).toHaveBeenCalledTimes(1);
    // But the event is NOT consumed — browser default and sibling
    // listeners are free to act on it.
    expect(ev!.defaultPrevented).toBe(false);
  });

  it('explicit target: HTMLElement scopes the binding; window keydowns do NOT fire', () => {
    restore = stubPlatform('MacIntel');
    const run = vi.fn();
    const cmd: CommandDescriptor = { id: 'scoped', title: 'Scoped', run };

    function App() {
      const ref = React.useRef<HTMLDivElement>(null);
      const [el, setEl] = React.useState<HTMLDivElement | null>(null);
      React.useEffect(() => {
        setEl(ref.current);
      }, []);
      useKeybinding({ key: 'Cmd+L', command: 'scoped', target: el });
      return <div ref={ref} data-testid="scope" tabIndex={0} />;
    }

    const { getByTestId } = render(
      <CommandRegistryProvider>
        <CommandContributor command={cmd} />
        <App />
      </CommandRegistryProvider>,
    );

    // window keydown should NOT fire the scoped binding
    act(() => {
      dispatchKeydown({ key: 'l', metaKey: true });
    });
    expect(run).not.toHaveBeenCalled();

    // dispatch on the scoped element fires
    const scope = getByTestId('scope');
    act(() => {
      scope.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'l', metaKey: true, bubbles: true, cancelable: true }),
      );
    });
    expect(run).toHaveBeenCalledTimes(1);
  });
});
