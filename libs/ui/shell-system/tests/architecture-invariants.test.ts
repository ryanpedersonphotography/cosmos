import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const REPO = resolve(__dirname, '..');
const ARCHITECTURE = readFileSync(resolve(REPO, 'ARCHITECTURE.md'), 'utf8');
const INDEX_TS = readFileSync(resolve(REPO, 'src/index.ts'), 'utf8');

// Workspace runs Node 20 (despite @types/node@^22 in devDependencies), so
// fs.globSync isn't available. Use this readdirSync-based helper instead.
function listFiles(dir: string, predicate: (p: string) => boolean): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(p, predicate));
    else if (entry.isFile() && predicate(p)) out.push(p);
  }
  return out;
}

/**
 * Keeps ARCHITECTURE.md mechanically aligned with reality. When this test
 * fails, EITHER the source has drifted from the doc OR the doc is stale —
 * both are bugs.
 */
describe('ARCHITECTURE.md is honest about the codebase', () => {
  it('every component / hook / factory mentioned in §2 actually exports from src/index.ts', () => {
    // Symbols the architecture doc lists as part of the public API. If you
    // add a new public export, mention it in ARCHITECTURE.md §2 and add it
    // here so the contract stays observable.
    const expectedExports = [
      // Components
      'Shell',
      'Panel',
      'PanelAction',
      'Toolbar',
      'Splitter',
      'SplitterHandle',
      'SplitSurface',
      'DockSurface',
      'ToolHost',
      'AddToolMenu',
      // Hooks
      'useShell',
      'useMode',
      'useSplitter',
      'useLocalStorageLayout',
      'useSavedToolConfigurations',
      // Factories
      'createToolRegistry',
      'composeRegistries',
      'defineTool',
      'defineConfiguration',
    ];
    const missing = expectedExports.filter(
      (sym) =>
        !new RegExp(`\\b${sym}\\b`).test(INDEX_TS) ||
        !new RegExp(`\\b${sym}\\b`).test(ARCHITECTURE),
    );
    expect(
      missing,
      'symbols mentioned in ARCHITECTURE.md must exist in src/index.ts (and vice versa)',
    ).toEqual([]);
  });

  it('every CSS entry point mentioned in §2 exists on disk', () => {
    const cssPaths = [
      'src/tokens/foundation.css',
      'src/tokens/themes/default-dark.css',
      'src/tokens/themes/default-light.css',
      'src/tokens/themes/ocean-dark.css',
      'src/tokens/themes/ocean-light.css',
      'src/tokens/styles/voyager.css',
      'src/tokens/styles/nautilus.css',
      'src/tokens/styles/meadow.css',
      'src/tokens/styles/observatory.css',
      'src/tokens/styles/lantern.css',
      'src/tokens/dockview-theme.css',
    ];
    const missing = cssPaths.filter((p) => !existsSync(resolve(REPO, p)));
    expect(missing, 'CSS entry points in ARCHITECTURE.md §2 must exist').toEqual([]);
  });

  it('the demo file referenced in §9 exists', () => {
    const demoFiles = ['examples/ide-demo/src/catalog.tsx', 'examples/ide-demo/src/App.tsx'];
    const missing = demoFiles.filter((p) => !existsSync(resolve(REPO, p)));
    expect(missing).toEqual([]);
  });

  it('the README references ARCHITECTURE.md as the integration guide', () => {
    const readme = readFileSync(resolve(REPO, 'README.md'), 'utf8');
    expect(readme).toMatch(/ARCHITECTURE\.md/i);
  });
});

/**
 * Lock the style / theme separation contract.
 *
 *   Style = geometry / density / typography (radius, size, pad, text, weight, …)
 *   Theme = color / palette (bg, fg, accent, border, ring, status, tone, …)
 *
 * If a style file declares color tokens, themes can't override them cleanly.
 * If a theme file declares geometry tokens, switching themes silently
 * resizes the chrome. Both directions are bugs; this test catches them at
 * the source-JSON layer before they reach generated CSS.
 */

// Tokens style files may not declare. Color territory belongs to themes.
const STYLE_FORBIDDEN_KEYS = new Set(['radius-pill']);
const STYLE_FORBIDDEN_PREFIXES = [
  'bg-',
  'fg-',
  'accent',
  'border',
  'ring',
  'tab-group',
  'status-',
  'tone-',
];

// Tokens theme files may not declare. Geometry/type territory belongs to styles + base.
const THEME_FORBIDDEN_PREFIXES = [
  'radius-',
  'size-',
  'pad-',
  'space-',
  'text-',
  'weight-',
  'letter-spacing-',
  'divider-',
  'opacity-',
  'dur-',
  'ease',
  'leading-',
];

function tokenKeys(jsonPath: string): string[] {
  const tokens = JSON.parse(readFileSync(jsonPath, 'utf8')) as Record<string, unknown>;
  return Object.keys(tokens).filter((key) => !key.startsWith('_'));
}

describe('style / theme content contract', () => {
  it('style JSONs declare only style-axis tokens — no color territory, no radius-pill', () => {
    const styleFiles = listFiles(resolve(REPO, 'tokens/styles'), (p) => p.endsWith('.json'));
    expect(styleFiles.length, 'expected to find style JSONs under tokens/styles/').toBeGreaterThan(
      0,
    );
    for (const file of styleFiles) {
      const forbidden = tokenKeys(file).filter((key) => {
        if (STYLE_FORBIDDEN_KEYS.has(key)) return true;
        return STYLE_FORBIDDEN_PREFIXES.some((p) => key.startsWith(p));
      });
      expect(forbidden, `${file} declares forbidden tokens: ${forbidden.join(', ')}`).toEqual([]);
    }
  });

  it('theme JSONs declare only color/palette tokens — no geometry or typography', () => {
    const themeFiles = listFiles(resolve(REPO, 'tokens/themes'), (p) => p.endsWith('.json'));
    expect(themeFiles.length, 'expected to find theme JSONs under tokens/themes/').toBeGreaterThan(
      0,
    );
    for (const file of themeFiles) {
      const forbidden = tokenKeys(file).filter((key) =>
        THEME_FORBIDDEN_PREFIXES.some((p) => key.startsWith(p)),
      );
      expect(
        forbidden,
        `${file} declares forbidden geometry/type tokens: ${forbidden.join(', ')}`,
      ).toEqual([]);
    }
  });
});

/**
 * Stale-CSS guard — every legacy CSS output from the pre-refactor contract
 * must be absent from both `src/tokens/` and `dist/`. Past renames left orphan
 * files behind that had to be removed by hand. The build now wipes generated
 * dirs before regenerating, and `clean: true` wipes dist/; this test locks in
 * that hygiene.
 */
describe('stale-CSS guard', () => {
  const STALE_PATHS = [
    'src/tokens/tokens.css',
    'src/tokens/styles.css',
    'src/tokens/light.css',
    'src/tokens/themes/ocean.css',
    'src/tokens/styles/manhattan.css',
    'src/tokens/styles/soho.css',
    'dist/tokens.css',
    'dist/styles.css',
    'dist/themes/ocean.css',
    'dist/styles/manhattan.css',
    'dist/styles/soho.css',
  ];
  for (const p of STALE_PATHS) {
    it(`${p} does not exist`, () => {
      expect(existsSync(resolve(REPO, p))).toBe(false);
    });
  }
});
