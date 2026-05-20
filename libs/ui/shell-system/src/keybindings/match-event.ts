import type { KeyMatch } from './types';

/**
 * Pure comparator: returns `true` iff `event` satisfies every modifier
 * AND key constraint declared by `match`.
 *
 * Modifier comparison is strict — a binding parsed from `'Cmd+S'` (which
 * on Mac becomes `{ meta: true, ctrl: false, alt: false, shift: false,
 * key: 's' }`) DOES NOT match a Cmd+Shift+S keydown. This avoids the
 * "Cmd+S also fires on Cmd+Shift+S" foot-gun that bites consumers when
 * a shortcut intended for "save" steals "save as".
 *
 * Key comparison is case-insensitive: `event.key` is lowercased before
 * comparison so `{ key: 's' }` matches whether or not Shift is held
 * (Shift state is gated separately by the modifier comparison above).
 *
 * Special note on `event.code` vs `event.key`: we deliberately use
 * `event.key` rather than `event.code`. `key` reflects the produced
 * character after keyboard layout (`'/'` on QWERTY vs `'`'` on Dvorak)
 * and is what binding strings like `'Cmd+/'` intuitively name. Layouts
 * that produce different characters for the same physical key (e.g.
 * accented-layout users binding `'Cmd+E'`) get the layout's character;
 * `event.code` would give physical-key invariance at the cost of
 * dropping the user's layout entirely. The trade-off here favors
 * character-level intuition over physical-layout invariance.
 *
 * @internal
 */
export function matchKeyEvent(match: KeyMatch, event: KeyboardEvent): boolean {
  if (event.metaKey !== match.meta) return false;
  if (event.ctrlKey !== match.ctrl) return false;
  if (event.altKey !== match.alt) return false;
  if (event.shiftKey !== match.shift) return false;
  return event.key.toLowerCase() === match.key;
}
