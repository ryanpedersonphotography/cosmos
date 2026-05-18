import * as React from 'react';

import { useCommandRegistry } from '../commands';
import { matchKeyEvent } from './match-event';
import { parseKeyString } from './parse-key';
import type { KeyMatch, UseKeybindingOptions } from './types';

/**
 * Declarative keyboard-to-command binding.
 *
 * Each call installs ONE binding on the resolved target (defaults to
 * `window`). When a `keydown` event matches the parsed key string AND
 * the optional `when` thunk returns truthy (or is absent), the hook:
 *
 *   1. Calls `event.preventDefault()` AND `event.stopPropagation()` —
 *      the binding "consumes" the matched event. Consumers who need
 *      the browser default (or sibling listeners on the same key)
 *      should gate with `when: () => false` rather than try to escape
 *      after the fact.
 *   2. Calls `useCommandRegistry().run(command)` (positional, no args).
 *      If `command` is not registered at dispatch time, a dev-mode
 *      `console.warn` fires and the throw from `run` is swallowed so a
 *      missing command doesn't crash the keydown pipeline. Production
 *      builds silently no-op on missing commands.
 *
 * # Composition with multiple bindings on the same key
 *
 * Multiple `useKeybinding` calls binding the SAME key are allowed and
 * independently evaluated — each installs its own listener and runs its
 * own `when` gate. If one gate returns false, others still match. The
 * registry's `run(...)` is invoked once per matching+ungated binding;
 * `preventDefault` / `stopPropagation` are called per match too (which
 * is a no-op after the first match in the same event, by spec).
 *
 * # `target` precedence and re-installation
 *
 * `target` defaults to `window` when omitted or `null`. The hook
 * re-installs the listener whenever the resolved target's reference
 * identity changes — passing a ref-derived element across renders is
 * safe.
 *
 * # React 19 strict-mode safety
 *
 * The `useEffect` cleanup is symmetric with install: every
 * `addEventListener` is paired with a `removeEventListener` on the
 * SAME target reference. Strict-mode's double-invoke runs the effect
 * twice; the first cleanup tears down the first install completely,
 * so the second install is fresh. Tested at
 * `tests/use-keybinding.test.tsx`.
 *
 * # preventDefault policy
 *
 * The default is to call `preventDefault` + `stopPropagation` on every
 * match (consume the event). Two escape hatches with distinct semantics:
 *
 *   - `when: () => false` — suppress dispatch entirely (no command runs;
 *     no event consumption).
 *   - `preventDefault: false` — dispatch the command but leave the event
 *     un-consumed (browser default + sibling listeners still fire).
 *
 * The first was the original A18 resolution; the second was added once a
 * real consumer surfaced (Tooltip's Esc-dismiss listener — Tooltip wants
 * the consumer's Esc keybindings to still fire while it closes itself).
 *
 * @example
 *   function Workspace() {
 *     useKeybinding({ key: 'Cmd+Shift+P', command: 'commands.openPalette' });
 *     useKeybinding({
 *       key: 'Escape',
 *       command: 'editor.cancelOperation',
 *       when: () => isEditorFocused(),
 *     });
 *     return <div>...</div>;
 *   }
 *
 * @public
 */
export function useKeybinding(options: UseKeybindingOptions): void {
  const { key, command, when, target, preventDefault = true } = options;
  const { run } = useCommandRegistry();

  // Parse once per key string change. parseKeyString throws on invalid
  // input — useMemo lets the error surface synchronously on the offending
  // render, so a typo'd binding fails loud at the call site.
  const match: KeyMatch = React.useMemo(() => parseKeyString(key), [key]);

  // Hold the latest `when` + `command` + `run` in refs so the keydown
  // handler we install once per target stays stable while still
  // dispatching against the latest values. Without this, every render
  // that passes a fresh `when` closure would re-install the listener.
  const whenRef = React.useRef(when);
  whenRef.current = when;
  const commandRef = React.useRef(command);
  commandRef.current = command;
  const runRef = React.useRef(run);
  runRef.current = run;
  const preventDefaultRef = React.useRef(preventDefault);
  preventDefaultRef.current = preventDefault;

  // Resolve target with a `window` default. Memoize so a stable
  // explicit target (most call sites) doesn't churn the effect deps.
  const resolvedTarget: EventTarget | null = React.useMemo(() => {
    if (target === undefined || target === null) {
      return typeof window === 'undefined' ? null : window;
    }
    return target;
  }, [target]);

  React.useEffect(() => {
    if (!resolvedTarget) return;

    const handler = (event: Event) => {
      // EventTarget hands us `Event`; narrow defensively. Non-keyboard
      // events on the same target name (shouldn't happen with
      // 'keydown', but the cast keeps us honest under strict TS).
      if (!(event instanceof KeyboardEvent)) return;

      if (!matchKeyEvent(match, event)) return;

      const gate = whenRef.current;
      if (gate && !gate()) return;

      // Consume the event before dispatching so an async `run` that
      // throws doesn't leave the browser-default flying. Skip when the
      // consumer opted out via `preventDefault: false` — see preventDefault
      // policy section in the export JSDoc.
      if (preventDefaultRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }

      try {
        // run() returns void | Promise<void>. Keybinding dispatch is
        // fire-and-forget — we don't await the promise (consumers
        // wanting pending state should call run directly). The `void`
        // operator marks the discard explicitly.
        void runRef.current(commandRef.current);
      } catch (err) {
        // The command-registry `run` throws on unknown id. Per Phase 1.2
        // design constraint, unknown command should NOT break the
        // binding (bindings author before commands register). Warn in
        // dev so the gap is observable; swallow in production.
        if (process.env.NODE_ENV !== 'production') {
          const message = err instanceof Error ? err.message : String(err);
          console.warn(
            `[shell-system] useKeybinding: dispatch of '${commandRef.current}' failed — ${message}`,
          );
        }
      }
    };

    resolvedTarget.addEventListener('keydown', handler);
    return () => {
      resolvedTarget.removeEventListener('keydown', handler);
    };
  }, [resolvedTarget, match]);
}
