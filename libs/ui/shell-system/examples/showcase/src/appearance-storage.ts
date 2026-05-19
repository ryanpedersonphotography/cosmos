import { useVersionedStorage } from 'shell-system';
import type { ModeName, StyleName, ThemeName } from './components/appearance-switcher';

export const APPEARANCE_KEY = 'showcase.appearance';
export const APPEARANCE_VERSION = 2 as const;

export interface AppearanceV2 {
  theme: ThemeName;
  mode: ModeName;
  style: StyleName;
}

interface AppearanceV1 {
  theme: ThemeName;
  mode: ModeName;
}

const DEFAULT_APPEARANCE: AppearanceV2 = {
  theme: 'default',
  mode: 'dark',
  style: 'voyager',
};

const VALID_THEMES = new Set<ThemeName>(['default', 'ocean']);
const VALID_MODES = new Set<ModeName>(['dark', 'light']);
const VALID_STYLES = new Set<StyleName>([
  'voyager',
  'nautilus',
  'meadow',
  'observatory',
  'lantern',
]);

/**
 * `useAppearance` — versioned-storage-backed appearance state.
 *
 * v1 carried `{ theme, mode }` only. v2 adds `style`. The migrator
 * inspects the incoming `version` (or unversioned `0` for legacy
 * payloads) and fills in the missing `style` with the default.
 *
 * Validation lives here, not in the migrator's call sites — the
 * migrator returns `null` on unrecognized shapes so the hook falls
 * back to defaults instead of silently corrupting state.
 */
export function useAppearance() {
  return useVersionedStorage<AppearanceV2>(APPEARANCE_KEY, DEFAULT_APPEARANCE, {
    currentVersion: APPEARANCE_VERSION,
    migrate: (legacy, fromVersion) => {
      if (typeof legacy !== 'object' || legacy === null) return null;
      const obj = legacy as Partial<AppearanceV1 & AppearanceV2>;
      if (!obj.theme || !VALID_THEMES.has(obj.theme)) return null;
      if (!obj.mode || !VALID_MODES.has(obj.mode)) return null;
      if (fromVersion < 2 || !obj.style || !VALID_STYLES.has(obj.style)) {
        return { theme: obj.theme, mode: obj.mode, style: DEFAULT_APPEARANCE.style };
      }
      return { theme: obj.theme, mode: obj.mode, style: obj.style };
    },
  });
}

/**
 * Test/demo helper — writes a v1 envelope directly to localStorage so
 * the next mount of `useAppearance` triggers the v1→v2 migration.
 * Returns true when the seed wrote successfully.
 */
export function seedLegacyV1Snapshot(snapshot: AppearanceV1 = { theme: 'ocean', mode: 'light' }) {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ version: 1, data: snapshot }));
    return true;
  } catch {
    return false;
  }
}
