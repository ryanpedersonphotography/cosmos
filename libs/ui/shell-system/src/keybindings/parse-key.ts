import type { KeyMatch } from './types';

/**
 * Detect macOS at runtime.
 *
 * # A18 spec-ambiguity resolution
 *
 * The roadmap (Phase 1.2 design constraints) called out that both
 * `navigator.platform` and `navigator.userAgentData?.platform` are
 * imperfect:
 *
 *   - `navigator.platform` is deprecated per MDN but ships everywhere
 *     including Safari, every Chromium release, and every Firefox
 *     release back to the dawn of time. It returns strings like
 *     `'MacIntel'`, `'Win32'`, `'Linux x86_64'`, `'iPhone'`.
 *
 *   - `navigator.userAgentData` is the modern replacement but is NOT
 *     implemented in Safari (still unsupported as of 2026-05) and
 *     Firefox (still flagged off). Using it as the primary signal
 *     silently breaks `Cmd+...` bindings on macOS Safari.
 *
 * We pick `navigator.platform` — it's the only signal that works on
 * every browser shell-system supports today, and the deprecation
 * pressure is theoretical (no removal scheduled). Trade-off accepted;
 * revisit if `navigator.platform` actually stops returning useful
 * strings in any major browser.
 *
 * The check is cached on first call (the platform doesn't change inside
 * a tab), which also lets the test suite stub `navigator.platform`
 * before any code consumes the helper.
 *
 * @internal
 */
let cachedIsMac: boolean | null = null;
export function isMac(): boolean {
  if (cachedIsMac !== null) return cachedIsMac;
  if (typeof navigator === 'undefined') {
    cachedIsMac = false;
    return cachedIsMac;
  }
  // navigator.platform is formally deprecated but still ships in every
  // browser we target (Safari has no replacement; userAgentData is
  // unimplemented). See the JSDoc above for the trade-off; the disable
  // is load-bearing for cross-browser support.
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- navigator.platform is the only cross-browser platform signal as of 2026-05; userAgentData is Safari/Firefox-unsupported
  const platform = navigator.platform;
  cachedIsMac = /Mac|iPhone|iPad|iPod/.test(platform);
  return cachedIsMac;
}

/**
 * Reset the cached `isMac()` result. Test-only helper — production code
 * never needs this because the platform string is fixed per tab.
 *
 * @internal
 */
export function resetIsMacCacheForTesting(): void {
  cachedIsMac = null;
}

/**
 * Parse a key string like `'Cmd+Shift+P'` into a normalized `KeyMatch`.
 *
 * Tokens are split on `+`, trimmed, and case-insensitively matched
 * against the modifier vocabulary:
 *
 *   - `cmd` / `command` / `meta` / `super` → meta (or ctrl on Win/Linux for `cmd`/`command`)
 *   - `ctrl` / `control` → ctrl
 *   - `alt` / `option` / `opt` → alt
 *   - `shift` → shift
 *
 * Anything else is the non-modifier `key`. Exactly one non-modifier
 * token must appear; zero or two-plus throws a descriptive Error so
 * binding mistakes fail loud at hook-setup time rather than silently at
 * dispatch.
 *
 * The non-modifier `key` is lowercased so `matchKeyEvent` can compare
 * case-insensitively against `KeyboardEvent.key` (which itself returns
 * `'P'` for shift-p and `'p'` otherwise — lowercasing both sides
 * decouples the binding shape from the user's Shift state choice).
 *
 * @internal
 */
export function parseKeyString(input: string): KeyMatch {
  const tokens = input.split('+').map((t) => t.trim());
  if (tokens.some((t) => t.length === 0)) {
    throw new Error(
      `[shell-system] useKeybinding: invalid key string '${input}' — empty token between '+' separators.`,
    );
  }

  let meta = false;
  let ctrl = false;
  let alt = false;
  let shift = false;
  const nonModifierTokens: string[] = [];

  const onMac = isMac();

  for (const token of tokens) {
    const lower = token.toLowerCase();
    switch (lower) {
      case 'cmd':
      case 'command':
        // Platform-conditional per design constraint: Cmd → meta on Mac,
        // ctrl elsewhere. Resolution happens here (not in matchKeyEvent)
        // so the parsed KeyMatch is platform-final.
        if (onMac) meta = true;
        else ctrl = true;
        break;
      case 'meta':
      case 'super':
        meta = true;
        break;
      case 'ctrl':
      case 'control':
        ctrl = true;
        break;
      case 'alt':
      case 'option':
      case 'opt':
        alt = true;
        break;
      case 'shift':
        shift = true;
        break;
      default:
        nonModifierTokens.push(token);
    }
  }

  if (nonModifierTokens.length === 0) {
    throw new Error(
      `[shell-system] useKeybinding: invalid key string '${input}' — no non-modifier key.`,
    );
  }
  if (nonModifierTokens.length > 1) {
    throw new Error(
      `[shell-system] useKeybinding: invalid key string '${input}' — multiple non-modifier keys [${nonModifierTokens.join(
        ', ',
      )}].`,
    );
  }

  // Length-1 guaranteed by the checks above; destructure-and-default
  // satisfies noUncheckedIndexedAccess without `!` or `as`.
  const [rawKey = ''] = nonModifierTokens;
  return {
    key: rawKey.toLowerCase(),
    meta,
    ctrl,
    alt,
    shift,
  };
}
