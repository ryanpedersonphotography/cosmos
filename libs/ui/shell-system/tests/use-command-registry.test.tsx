import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import * as React from 'react';

import {
  CommandContributor,
  CommandRegistryProvider,
  createCommandRegistry,
  useCommandRegistry,
} from '@/commands';
import type { CommandDescriptor, CommandRegistry, UseCommandRegistryResult } from '@/commands';

/**
 * Probe that hands the live `useCommandRegistry` result back through a ref-y
 * callback. Tests use the captured result directly to read snapshots / call
 * mutators without re-renders (the hook does most of its work synchronously).
 */
function HookProbe({ onResult }: { onResult: (r: UseCommandRegistryResult) => void }) {
  const result = useCommandRegistry();
  // Forward on every commit so the test always sees the latest snapshot
  // identity post-render. The hook itself is what notifies on store
  // updates via useSyncExternalStore.
  React.useEffect(() => {
    onResult(result);
  });
  return <div data-testid="commands">{Object.keys(result.commands).sort().join(',')}</div>;
}

function lastResult(rs: UseCommandRegistryResult[]): UseCommandRegistryResult {
  const r = rs[rs.length - 1];
  if (!r) throw new Error('no result captured');
  return r;
}

describe('useCommandRegistry — registration via <CommandContributor>', () => {
  it('mounted contributor makes the command appear in commands; unmount removes it', () => {
    const results: UseCommandRegistryResult[] = [];
    const fmt: CommandDescriptor<{ uri: string }> = {
      id: 'editor.formatDocument',
      title: 'Format Document',
      run: vi.fn(),
    };

    function Host({ mounted }: { mounted: boolean }) {
      return (
        <CommandRegistryProvider>
          {mounted ? <CommandContributor command={fmt} /> : null}
          <HookProbe onResult={(r) => results.push(r)} />
        </CommandRegistryProvider>
      );
    }

    const { rerender, getByTestId } = render(<Host mounted={true} />);
    expect(getByTestId('commands').textContent).toBe('editor.formatDocument');
    expect(lastResult(results).commands['editor.formatDocument']).toBe(fmt);

    rerender(<Host mounted={false} />);
    expect(getByTestId('commands').textContent).toBe('');
    expect(lastResult(results).commands['editor.formatDocument']).toBeUndefined();
  });

  it('two contributors compose into one snapshot; both unmount cleans up', () => {
    const a: CommandDescriptor = {
      id: 'a.cmd',
      title: 'A',
      run: () => undefined,
    };
    const b: CommandDescriptor = {
      id: 'b.cmd',
      title: 'B',
      run: () => undefined,
    };
    function Host({ mountA, mountB }: { mountA: boolean; mountB: boolean }) {
      return (
        <CommandRegistryProvider>
          {mountA ? <CommandContributor command={a} /> : null}
          {mountB ? <CommandContributor command={b} /> : null}
          <HookProbe onResult={() => undefined} />
        </CommandRegistryProvider>
      );
    }
    const { rerender, getByTestId } = render(<Host mountA={true} mountB={true} />);
    expect(getByTestId('commands').textContent).toBe('a.cmd,b.cmd');

    rerender(<Host mountA={true} mountB={false} />);
    expect(getByTestId('commands').textContent).toBe('a.cmd');

    rerender(<Host mountA={false} mountB={false} />);
    expect(getByTestId('commands').textContent).toBe('');
  });
});

describe('useCommandRegistry — duplicate id policy', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('later registration wins with a dev-mode warn (commands lookup reflects later descriptor)', () => {
    const earlier: CommandDescriptor = {
      id: 'dup.cmd',
      title: 'Earlier',
      run: () => undefined,
    };
    const later: CommandDescriptor = {
      id: 'dup.cmd',
      title: 'Later',
      run: () => undefined,
    };
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <CommandContributor command={earlier} />
        <CommandContributor command={later} />
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("duplicate command id 'dup.cmd'"));
    const snap = lastResult(results).commands;
    expect(snap['dup.cmd']?.title).toBe('Later');
  });

  it('createCommandRegistry warns + later-wins on catalog-time duplicates', () => {
    const a: CommandDescriptor = { id: 'x', title: 'first', run: () => undefined };
    const b: CommandDescriptor = { id: 'x', title: 'second', run: () => undefined };
    const registry = createCommandRegistry({ commands: [a, b] });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("duplicate command id 'x'"));
    expect(registry.x?.title).toBe('second');
  });
});

describe('useCommandRegistry — run() dispatch', () => {
  it('run(id, args) returns the result of descriptor.run(args)', () => {
    const sync: CommandDescriptor<{ n: number }> = {
      id: 'sync.cmd',
      title: 'sync',
      run: vi.fn(),
    };
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <CommandContributor command={sync} />
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    act(() => {
      void lastResult(results).run<{ n: number }>('sync.cmd', { n: 42 });
    });
    expect(sync.run).toHaveBeenCalledWith({ n: 42 });
  });

  it('run() is await-able when the descriptor returns a Promise', async () => {
    let resolveInner: (() => void) | null = null;
    const inner = new Promise<void>((resolve) => {
      resolveInner = resolve;
    });
    const asyncCmd: CommandDescriptor = {
      id: 'async.cmd',
      title: 'async',
      run: () => inner,
    };
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <CommandContributor command={asyncCmd} />
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    let runResult: ReturnType<UseCommandRegistryResult['run']> | undefined;
    act(() => {
      runResult = lastResult(results).run('async.cmd');
    });
    expect(runResult).toBeInstanceOf(Promise);
    let settled = false;
    const runPromise = runResult as unknown as Promise<void>;
    void runPromise.then(() => {
      settled = true;
    });
    expect(settled).toBe(false);
    await act(async () => {
      resolveInner?.();
      await runPromise;
    });
    expect(settled).toBe(true);
  });

  it('run() throws a descriptive error for an unknown id', () => {
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    expect(() => lastResult(results).run('nope.cmd')).toThrow(
      /no command registered with id 'nope.cmd'/,
    );
  });
});

describe('useCommandRegistry — imperative register/unregister', () => {
  it('register returns a cleanup function that unregisters the descriptor', () => {
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    const descriptor: CommandDescriptor = {
      id: 'imp.cmd',
      title: 'imp',
      run: () => undefined,
    };
    let cleanup: (() => void) | undefined;
    act(() => {
      cleanup = lastResult(results).register(descriptor);
    });
    expect(lastResult(results).commands['imp.cmd']).toBe(descriptor);
    act(() => {
      cleanup?.();
    });
    expect(lastResult(results).commands['imp.cmd']).toBeUndefined();
  });

  it('unregister(id) removes whatever is currently parked under id', () => {
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider>
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    const descriptor: CommandDescriptor = {
      id: 'imp2.cmd',
      title: 'imp2',
      run: () => undefined,
    };
    act(() => {
      lastResult(results).register(descriptor);
    });
    expect(lastResult(results).commands['imp2.cmd']).toBe(descriptor);
    act(() => {
      lastResult(results).unregister('imp2.cmd');
    });
    expect(lastResult(results).commands['imp2.cmd']).toBeUndefined();
  });

  it('register(sameDescriptorReference) is idempotent: no warn, snapshot identity unchanged, cleanup still detaches', () => {
    const results: UseCommandRegistryResult[] = [];
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <CommandRegistryProvider>
          <HookProbe onResult={(r) => results.push(r)} />
        </CommandRegistryProvider>,
      );
      const descriptor: CommandDescriptor = {
        id: 'idem.cmd',
        title: 'idem',
        run: () => undefined,
      };
      let cleanupA: (() => void) | undefined;
      let cleanupB: (() => void) | undefined;
      act(() => {
        cleanupA = lastResult(results).register(descriptor);
      });
      const snapshotAfterFirst = lastResult(results).commands;
      const resultsLengthAfterFirst = results.length;
      act(() => {
        cleanupB = lastResult(results).register(descriptor);
      });
      // Same-reference re-registration: NO duplicate-id warn (it's not a
      // duplicate, it's the same registration).
      expect(warnSpy).not.toHaveBeenCalled();
      // Snapshot identity unchanged — no re-render churn for subscribers.
      expect(lastResult(results).commands).toBe(snapshotAfterFirst);
      expect(results.length).toBe(resultsLengthAfterFirst);
      // Either cleanup still detaches the descriptor.
      act(() => {
        cleanupB?.();
      });
      expect(lastResult(results).commands['idem.cmd']).toBeUndefined();
      // The other cleanup is now a no-op (slot is empty).
      act(() => {
        cleanupA?.();
      });
      expect(lastResult(results).commands['idem.cmd']).toBeUndefined();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('cleanup is closure-bound: a later overwrite "wins" and the prior cleanup is a no-op', () => {
    const results: UseCommandRegistryResult[] = [];
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <CommandRegistryProvider>
          <HookProbe onResult={(r) => results.push(r)} />
        </CommandRegistryProvider>,
      );
      const first: CommandDescriptor = { id: 'race.cmd', title: 'first', run: () => undefined };
      const second: CommandDescriptor = { id: 'race.cmd', title: 'second', run: () => undefined };
      let cleanupFirst: (() => void) | undefined;
      act(() => {
        cleanupFirst = lastResult(results).register(first);
      });
      act(() => {
        lastResult(results).register(second);
      });
      // `second` won; cleanup of `first` should NOT pull `second` off.
      act(() => {
        cleanupFirst?.();
      });
      expect(lastResult(results).commands['race.cmd']).toBe(second);
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe('useCommandRegistry — initialRegistry seeding', () => {
  it('CommandRegistryProvider seeds from initialRegistry (createCommandRegistry output)', () => {
    const seeded = createCommandRegistry({
      commands: [
        { id: 'seed.a', title: 'A', run: () => undefined },
        { id: 'seed.b', title: 'B', run: () => undefined },
      ],
    });
    const results: UseCommandRegistryResult[] = [];
    render(
      <CommandRegistryProvider initialRegistry={seeded}>
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    const snap = lastResult(results).commands;
    expect(Object.keys(snap).sort()).toEqual(['seed.a', 'seed.b']);
  });
});

describe('useCommandRegistry — no-provider fallback', () => {
  it('register/run work when no <CommandRegistryProvider> is mounted (tree-local fallback)', () => {
    const results: UseCommandRegistryResult[] = [];
    render(<HookProbe onResult={(r) => results.push(r)} />);
    const descriptor: CommandDescriptor = {
      id: 'fallback.cmd',
      title: 'fb',
      run: vi.fn(),
    };
    act(() => {
      lastResult(results).register(descriptor);
    });
    expect(lastResult(results).commands['fallback.cmd']).toBe(descriptor);
    act(() => {
      void lastResult(results).run('fallback.cmd', { a: 1 });
    });
    expect(descriptor.run).toHaveBeenCalledWith({ a: 1 });
  });
});

describe('useCommandRegistry — identity stability', () => {
  it('register / unregister / run identities are stable across re-renders that do not change registrations', () => {
    const results: UseCommandRegistryResult[] = [];
    function Wrapper() {
      return (
        <CommandRegistryProvider>
          <HookProbe onResult={(r) => results.push(r)} />
        </CommandRegistryProvider>
      );
    }
    const { rerender } = render(<Wrapper />);
    rerender(<Wrapper />);
    rerender(<Wrapper />);
    expect(results.length).toBeGreaterThanOrEqual(3);
    const first = results[0]!;
    const last = results[results.length - 1]!;
    expect(first.register).toBe(last.register);
    expect(first.unregister).toBe(last.unregister);
    expect(first.run).toBe(last.run);
  });

  it('commands snapshot identity is stable while no registration changes', () => {
    const results: UseCommandRegistryResult[] = [];
    function Wrapper() {
      return (
        <CommandRegistryProvider>
          <HookProbe onResult={(r) => results.push(r)} />
        </CommandRegistryProvider>
      );
    }
    const { rerender } = render(<Wrapper />);
    const before = lastResult(results).commands;
    rerender(<Wrapper />);
    rerender(<Wrapper />);
    const after = lastResult(results).commands;
    expect(after).toBe(before);
  });
});

describe('useCommandRegistry — ADR-0002 type boundary (compile-time smoke)', () => {
  it('commands is Record<string, CommandDescriptor<any>> at runtime; per-call narrowing succeeds', () => {
    // Compile-time-flavored smoke: this test compiles only if the
    // erased-boundary contract holds. The runtime assertion is incidental.
    const results: UseCommandRegistryResult[] = [];
    const sized: CommandDescriptor<{ width: number }> = {
      id: 'box.resize',
      title: 'Resize',
      run: vi.fn(),
    };
    render(
      <CommandRegistryProvider>
        <CommandContributor command={sized} />
        <HookProbe onResult={(r) => results.push(r)} />
      </CommandRegistryProvider>,
    );
    const snap: CommandRegistry = lastResult(results).commands;
    // Heterogeneous narrowing — the registry stores `<any>` so this is a
    // safe cast at the boundary; consumers pick the right shape per id.
    const d = snap['box.resize'] as CommandDescriptor<{ width: number }> | undefined;
    expect(d).toBeDefined();
    void d?.run({ width: 320 });
    expect(sized.run).toHaveBeenCalledWith({ width: 320 });
    act(() => {
      void lastResult(results).run<{ width: number }>('box.resize', { width: 480 });
    });
    expect(sized.run).toHaveBeenCalledWith({ width: 480 });
  });
});
