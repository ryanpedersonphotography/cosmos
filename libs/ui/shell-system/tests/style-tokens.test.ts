import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

/**
 * Style-axis sanity checks — assert that the generated style CSS files
 * actually carry the overrides their JSON sources promise, and that no
 * non-baseline style accidentally redeclares a baseline value (dead
 * override — usually a copy-paste leftover).
 *
 * The five styles form a 2×2 matrix plus a balanced center:
 *                Sharp         Soft
 *   Dense        Nautilus      Lantern
 *   Airy         Observatory   Meadow
 *   Balanced     Voyager (the baseline; full component-style contract)
 *
 * Voyager IS the baseline source for the component-style surface and is
 * exempt from the dead-override invariant by definition — its declarations
 * ARE the baseline values. The counter-style invariant applies only to the
 * two diagonal pairs (Nautilus↔Meadow, Observatory↔Lantern) and only on the
 * axis-defining tokens — incidental overlaps like weight-header: 600 between
 * Nautilus and Observatory are allowed.
 *
 * Reads from `src/tokens/styles/` and `tokens/styles/` (generated/source).
 */

const ROOT = resolve(__dirname, '..');
const VOYAGER_CSS = resolve(ROOT, 'src/tokens/styles/voyager.css');

const STYLES = ['voyager', 'nautilus', 'meadow', 'observatory', 'lantern'] as const;
type Style = (typeof STYLES)[number];
const STYLE_PATHS = Object.fromEntries(
  STYLES.map((name) => [name, resolve(ROOT, `src/tokens/styles/${name}.css`)]),
) as Record<Style, string>;
const STYLE_JSON_PATHS = Object.fromEntries(
  STYLES.map((name) => [name, resolve(ROOT, `tokens/styles/${name}.json`)]),
) as Record<Style, string>;

function parseCustomProps(css: string): Map<string, string> {
  const out = new Map<string, string>();
  const re = /(--shell-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  for (const match of css.matchAll(re)) {
    const name = match[1]!.trim();
    const value = match[2]!
      .trim()
      .replace(/\s*\/\*\*?[^*]*\*\/\s*$/, '')
      .trim();
    out.set(name, value);
  }
  return out;
}

// Read the keys a style JSON DECLARES (excluding `_design-intent` and other
// `_`-prefixed meta keys). These are the only tokens for which the
// dead-override invariant applies — non-declared tokens are inherited
// voyager-baseline emissions and matching baseline is correct for those.
function declaredTokenKeys(jsonPath: string): string[] {
  const obj = JSON.parse(readFileSync(jsonPath, 'utf8')) as Record<string, unknown>;
  return Object.keys(obj)
    .filter((key) => !key.startsWith('_'))
    .map((key) => `--shell-${key}`);
}

describe('style-axis tokens — five styles', () => {
  let voyagerBaseline: Map<string, string>;
  const styles = {} as Record<Style, Map<string, string>>;

  beforeAll(() => {
    const allExist = existsSync(VOYAGER_CSS) && STYLES.every((s) => existsSync(STYLE_PATHS[s]));
    if (!allExist) {
      execSync('pnpm tokens', { cwd: ROOT, stdio: 'inherit' });
    }
    voyagerBaseline = parseCustomProps(readFileSync(VOYAGER_CSS, 'utf8'));
    for (const name of STYLES) {
      styles[name] = parseCustomProps(readFileSync(STYLE_PATHS[name], 'utf8'));
    }
  }, 60_000);

  describe('Voyager — balanced default (baseline source)', () => {
    it('emits the three baseline radii at the .shell-style-voyager scope', () => {
      // Voyager.css declares the full component-style contract for the
      // explicit baseline style.
      expect(styles.voyager.get('--shell-radius-surface')).toBe('0');
      expect(styles.voyager.get('--shell-radius-input')).toBe('3px');
      expect(styles.voyager.get('--shell-radius-chip')).toBe('4px');
    });

    it('does NOT declare radius-pill (now a foundation.json primitive)', () => {
      expect(styles.voyager.get('--shell-radius-pill')).toBeUndefined();
    });
  });

  describe('Nautilus — instrument-panel, sharp + dense', () => {
    it('carries the design-intent overrides', () => {
      // Off-scale raw values (intentionally between space-N increments).
      expect(styles.nautilus.get('--shell-radius-input')).toBe('0');
      expect(styles.nautilus.get('--shell-radius-chip')).toBe('0');
      expect(styles.nautilus.get('--shell-pad-toolbar-item')).toBe('5px');
      expect(styles.nautilus.get('--shell-text-md')).toBe('12px');
      expect(styles.nautilus.get('--shell-weight-header')).toBe('600');
      expect(styles.nautilus.get('--shell-letter-spacing-header')).toBe('0.04em');
      expect(styles.nautilus.get('--shell-opacity-muted')).toBe('1');

      // Aligned values reference {space-*}.
      expect(styles.nautilus.get('--shell-size-header')).toBe('var(--shell-space-24)');
      expect(styles.nautilus.get('--shell-size-toolbar')).toBe('var(--shell-space-28)');
      expect(styles.nautilus.get('--shell-size-toolbar-item')).toBe('var(--shell-space-24)');
      expect(styles.nautilus.get('--shell-pad-panel-header')).toBe('var(--shell-space-8)');
    });
  });

  describe('Meadow — calm, soft + airy (counter to Nautilus)', () => {
    it('carries the design-intent overrides', () => {
      // Off-scale raw values.
      expect(styles.meadow.get('--shell-radius-input')).toBe('6px');
      expect(styles.meadow.get('--shell-radius-chip')).toBe('8px');
      expect(styles.meadow.get('--shell-size-toolbar')).toBe('36px');
      expect(styles.meadow.get('--shell-size-toolbar-item')).toBe('30px');

      // Aligned values reference {space-*}.
      expect(styles.meadow.get('--shell-size-header')).toBe('var(--shell-space-32)');
      expect(styles.meadow.get('--shell-pad-panel-header')).toBe('var(--shell-space-14)');
      expect(styles.meadow.get('--shell-pad-toolbar-item')).toBe('var(--shell-space-8)');
    });

    it('moves radii in the opposite direction from Nautilus', () => {
      const meadowRadius = parseFloat(styles.meadow.get('--shell-radius-input') ?? '0');
      const nautilusRadius = parseFloat(styles.nautilus.get('--shell-radius-input') ?? '0');
      const baselineRadius = parseFloat(voyagerBaseline.get('--shell-radius-input') ?? '0');
      expect(meadowRadius).toBeGreaterThan(baselineRadius);
      expect(nautilusRadius).toBeLessThan(baselineRadius);
    });
  });

  describe('Observatory — scientific, sharp + airy', () => {
    it('carries the design-intent overrides', () => {
      // Sharp like Nautilus.
      expect(styles.observatory.get('--shell-radius-input')).toBe('0');
      expect(styles.observatory.get('--shell-radius-chip')).toBe('0');

      // Airy like Meadow — off-scale raw values for toolbar geometry.
      expect(styles.observatory.get('--shell-size-toolbar')).toBe('36px');
      expect(styles.observatory.get('--shell-size-toolbar-item')).toBe('30px');

      // Aligned values reference {space-*}.
      expect(styles.observatory.get('--shell-size-header')).toBe('var(--shell-space-32)');
      expect(styles.observatory.get('--shell-size-action')).toBe('var(--shell-space-24)');
      expect(styles.observatory.get('--shell-pad-panel-header')).toBe('var(--shell-space-14)');
      expect(styles.observatory.get('--shell-pad-toolbar-item')).toBe('var(--shell-space-8)');

      // Most prominent label/header tracking of the five — Observatory's data-density signature.
      expect(styles.observatory.get('--shell-weight-header')).toBe('600');
      expect(styles.observatory.get('--shell-letter-spacing-header')).toBe('0.06em');
      expect(styles.observatory.get('--shell-letter-spacing-label')).toBe('0.10em');
    });
  });

  describe('Lantern — warm-workbench, soft + dense', () => {
    it('carries the design-intent overrides', () => {
      // Softer than Voyager but less than Meadow.
      expect(styles.lantern.get('--shell-radius-input')).toBe('4px');
      expect(styles.lantern.get('--shell-radius-chip')).toBe('5px');

      // Dense like Nautilus — aligned values.
      expect(styles.lantern.get('--shell-size-header')).toBe('var(--shell-space-24)');
      expect(styles.lantern.get('--shell-size-toolbar')).toBe('var(--shell-space-28)');
      expect(styles.lantern.get('--shell-size-toolbar-item')).toBe('var(--shell-space-24)');
      expect(styles.lantern.get('--shell-size-tab-height')).toBe('var(--shell-space-24)');
      expect(styles.lantern.get('--shell-size-action')).toBe('var(--shell-space-20)');
      expect(styles.lantern.get('--shell-pad-panel-header')).toBe('var(--shell-space-8)');

      // pad-toolbar-item intentionally NOT overridden — baseline 6px is already
      // "looser than Nautilus, tighter than Meadow," carrying Lantern's intent
      // via inherited voyager value. The dead-override invariant guards this.
      const lanternPad = styles.lantern.get('--shell-pad-toolbar-item');
      expect(lanternPad).toBe(voyagerBaseline.get('--shell-pad-toolbar-item'));

      // Workbench signature: heavier headers + thicker dividers.
      expect(styles.lantern.get('--shell-weight-header')).toBe('600');
      expect(styles.lantern.get('--shell-divider-size')).toBe('2px');
    });
  });

  describe('invariant — no dead overrides (non-baseline styles only)', () => {
    // Voyager is exempt: it IS the source of the baseline, so its values
    // matching baseline is correct, not a dead override.
    //
    // For non-Voyager styles, "dead override" = the style JSON DECLARES a
    // token but its emitted value matches Voyager's baseline. Tokens the
    // style JSON does NOT declare are voyager-baseline emissions (the build
    // sources voyager.json for non-Voyager styles so every style CSS is
    // self-contained); those matching baseline is correct, not a dead
    // override. Restricting the check to declared keys is what makes this
    // invariant meaningful under the self-contained style contract.
    const NON_BASELINE: Style[] = ['nautilus', 'meadow', 'observatory', 'lantern'];
    for (const name of NON_BASELINE) {
      it(`${name} does not declare any token whose emitted value matches Voyager-baseline`, () => {
        const declared = declaredTokenKeys(STYLE_JSON_PATHS[name]);
        const dead: string[] = [];
        for (const token of declared) {
          const styleValue = styles[name].get(token);
          const baselineValue = voyagerBaseline.get(token);
          if (styleValue !== undefined && styleValue === baselineValue) {
            dead.push(`${token}=${styleValue}`);
          }
        }
        expect(
          dead,
          `${name} declares tokens that match Voyager-baseline — dead overrides: ${dead.join(', ')}`,
        ).toEqual([]);
      });
    }
  });

  describe('invariant — counter-style pairs differ on the axis-defining tokens', () => {
    // The two diagonal counter-style pairs must differ on the tokens that
    // actually define each axis. Incidental overlaps elsewhere are fine
    // (e.g. weight-header: 600 is shared by Nautilus + Observatory because
    // both are "precise" styles — that's not a collapse, it's intent).
    const AXIS_TOKENS = [
      '--shell-radius-input', // sharp/soft axis
      '--shell-size-header', // dense/airy axis
      '--shell-size-toolbar', // dense/airy axis
      '--shell-pad-toolbar-item', // dense/airy axis
    ];
    const pairs: [Style, Style][] = [
      ['nautilus', 'meadow'],
      ['observatory', 'lantern'],
    ];
    for (const [a, b] of pairs) {
      it(`${a} ↔ ${b} differ on every axis-defining token`, () => {
        for (const token of AXIS_TOKENS) {
          expect(
            styles[a].get(token),
            `${a} and ${b} must differ on ${token} (they're diagonal counter-styles)`,
          ).not.toBe(styles[b].get(token));
        }
      });
    }
  });
});
