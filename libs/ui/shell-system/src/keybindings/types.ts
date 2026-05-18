/**
 * Public types for the headless keybinding primitive (Phase 1.2).
 *
 * Sibling to `src/commands/types.ts`: commands are the dispatch units,
 * keybindings are one of several call-site contributors that invoke them.
 * `useKeybinding` consumes a registered command id, runs `match-event`
 * against keyboard input, and dispatches via `useCommandRegistry().run`.
 */

/**
 * A parsed key-string in a normalized shape that `matchKeyEvent` compares
 * against a `KeyboardEvent`.
 *
 * Modifiers are stored as the absolute boolean each variant of the input
 * string resolved to AFTER platform conditional resolution:
 *
 *   `'Cmd+S'` on macOS  → `{ meta: true, key: 's' }`
 *   `'Cmd+S'` on Linux  → `{ ctrl: true, key: 's' }`
 *   `'Ctrl+S'` anywhere → `{ ctrl: true, key: 's' }`
 *
 * Storing the post-resolution shape (rather than carrying a `cmd` token
 * around) keeps `matchKeyEvent` a pure boolean comparison and concentrates
 * platform branching in `parseKeyString`.
 */
export interface KeyMatch {
  /** Lowercased non-modifier key (`'s'`, `'p'`, `'escape'`, `'arrowup'`, `' '`). */
  key: string;
  /** True when the binding requires `event.metaKey` (Cmd on mac). */
  meta: boolean;
  /** True when the binding requires `event.ctrlKey`. */
  ctrl: boolean;
  /** True when the binding requires `event.altKey` (Option on mac). */
  alt: boolean;
  /** True when the binding requires `event.shiftKey`. */
  shift: boolean;
}

/**
 * Options passed to `useKeybinding`.
 *
 * The hook is declarative: each `useKeybinding` call installs one binding
 * that, while mounted, listens for matching `keydown` events on the
 * resolved target and dispatches the named command via
 * `useCommandRegistry().run(command)`.
 */
export interface UseKeybindingOptions {
  /**
   * Human-readable key string. Accepts modifier tokens joined by `+`:
   *
   *   - `Cmd` — `metaKey` on macOS, `ctrlKey` on Win/Linux (platform-conditional).
   *   - `Ctrl` — always `ctrlKey`.
   *   - `Alt` / `Option` — always `altKey`.
   *   - `Shift` — always `shiftKey`.
   *
   * The trailing token is the key itself (case-insensitive):
   * `'P'`, `'Escape'`, `'ArrowUp'`, `'F12'`, `' '` (space), etc.
   *
   * Examples: `'Cmd+Shift+P'`, `'Ctrl+S'`, `'Escape'`, `'Shift+Alt+F'`.
   */
  key: string;
  /**
   * Id of a command registered with `useCommandRegistry`. On match the
   * hook calls `useCommandRegistry().run(command)` with no args. The id
   * does NOT need to be registered at the time `useKeybinding` mounts —
   * dispatch is resolved at keydown time, so contributors can mount /
   * unmount independently of the binding.
   *
   * If no command is registered with this id at dispatch time, the hook
   * logs a dev-mode `console.warn` and does NOT throw (an unknown
   * command should not break a binding authored before the command
   * registered).
   */
  command: string;
  /**
   * Optional pure thunk gating dispatch. Called on EVERY matching
   * `keydown`; returning `false` skips both `run(...)` AND the
   * `preventDefault` / `stopPropagation` side effects (so the browser
   * default and other listeners stay un-molested for gated-out keys).
   *
   * Identity stability is NOT required — the hook reads the latest
   * `when` from the latest render on each event, so consumers may pass
   * a fresh closure per render. Internal memoization is intentionally
   * absent; consumers who want to skip re-renders should memoize at the
   * call site.
   */
  when?: () => boolean;
  /**
   * Optional listener root. Defaults to `window`. Pass an `HTMLElement`
   * (e.g. an editor pane) to scope the binding; pass `document` for
   * cross-frame coverage when a specific element ref isn't yet
   * available. The hook re-installs the listener if `target` identity
   * changes.
   */
  target?: HTMLElement | Document | Window | null;
  /**
   * When the binding matches, call `event.preventDefault()` and
   * `event.stopPropagation()`. Defaults to `true` — the binding consumes
   * the matched event so the browser default + sibling listeners don't
   * also fire.
   *
   * Pass `false` when the consumer wants the command to dispatch AND the
   * event to continue propagating (e.g. an "observe this key" command
   * that records the press without intercepting it, or an Esc binding
   * that should fire alongside a Tooltip's own Esc-dismiss listener).
   * This is a different escape hatch from `when: () => false` — that one
   * suppresses dispatch entirely; this one dispatches but leaves the
   * event un-consumed.
   */
  preventDefault?: boolean;
}
