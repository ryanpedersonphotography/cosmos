import StyleDictionary from 'style-dictionary';
import { mkdirSync, rmSync } from 'node:fs';

/**
 * Programmatic Style Dictionary build.
 *
 * Three orthogonal appearance axes — Theme × Mode × Style — each get an
 * explicit class. There is no implicit baseline; an unclassed Shell has
 * foundation tokens only (raw scales) and renders without color or component
 * style. Apply all three classes to ONE element (default: <Shell>; SSR
 * exception: <html>) — they are not split across ancestors.
 *
 * Theme × Mode (4 combinations):
 *   .shell-theme-default.shell-mode-dark
 *   .shell-theme-default.shell-mode-light
 *   .shell-theme-ocean.shell-mode-dark
 *   .shell-theme-ocean.shell-mode-light
 *
 * Style (5 cells in a sharp × dense / sharp × airy / soft × dense / soft × airy
 * matrix with a balanced center):
 *                 Sharp           Soft
 *   Dense         Nautilus        Lantern
 *   Airy          Observatory     Meadow
 *   Balanced      Voyager (center; explicit baseline contract)
 *
 * Voyager declares the FULL component-style contract (radii, sizes, paddings,
 * divider thickness, text scale, weights, tracking, opacity). The other four
 * styles source `voyager.json` plus their own JSON and emit the merged surface
 * (Voyager values where the style doesn't override; the style's values where
 * it does). This makes "exactly one style file is required" honest — applying
 * any single `.shell-style-*` class produces a complete component-style token
 * surface.
 *
 * Foundation (raw design scales — space, fonts, motion, z-indices, radius-pill,
 * leading) lives at `:root`. Themes and styles declare their tokens at their
 * own class selectors and descendants inherit.
 */

// ─── Pre-build clean ──────────────────────────────────────────────────────
// src/tokens/themes and src/tokens/styles are generated-only directories.
// NEVER hand-author CSS in them — it will be wiped on every `pnpm tokens`.
// Hand-authored CSS lives at src/tokens/dockview-theme.css, which sits at the
// directory root and is NOT touched by this clean step.
rmSync('src/tokens/foundation.css', { force: true });
rmSync('src/tokens/themes', { recursive: true, force: true });
rmSync('src/tokens/styles', { recursive: true, force: true });
// Legacy paths from past renames — defensive sweep so the stale-CSS guard
// stays green even when running on a workspace that pre-dates this refactor.
rmSync('src/tokens/tokens.css', { force: true });
rmSync('src/tokens/styles.css', { force: true });
rmSync('src/tokens/light.css', { force: true });

mkdirSync('src/tokens/themes', { recursive: true });
mkdirSync('src/tokens/styles', { recursive: true });

StyleDictionary.registerTransform({
  name: 'name/shell',
  type: 'name',
  transform: (token) => `shell-${token.path.join('-')}`,
});

const CSS_TRANSFORMS = ['attribute/cti', 'name/shell', 'time/seconds', 'color/css'];

const header = (extra) => () => [
  'shell-system tokens — generated from tokens/*.json by style-dictionary.',
  'Do NOT hand-edit. Run `pnpm tokens` to regenerate after changing JSON sources.',
  ...(extra ?? []),
];

/**
 * Build specs — one per generated CSS output. Each spec defines:
 *   source:           which JSON files compose this build
 *   buildPath:        output directory (relative to repo root)
 *   destination:      output filename
 *   selector:         CSS selector for the variable block
 *   outputReferences: preserve var() references in output
 *   filter:           optional per-token predicate that limits emission
 */
const STYLE_VARIANTS = [
  ['nautilus', 'Nautilus — instrument-panel, compact, precise. Sharp + dense.'],
  ['meadow', 'Meadow — calm, open, gentle. Soft + airy. Counter to Nautilus.'],
  ['observatory', 'Observatory — scientific, gridded, data-focused. Sharp + airy.'],
  ['lantern', 'Lantern — layered, warm-workbench. Soft + dense. Counter to Observatory.'],
];

const BUILDS = [
  {
    name: 'foundation',
    // Raw design scales only: space, fonts, motion, z-indices, radius-pill,
    // line-height ratios. No colors, no component-style tokens. An unclassed
    // Shell has foundation tokens but no theme/style — by design.
    source: ['tokens/foundation.json'],
    buildPath: 'src/tokens/',
    destination: 'foundation.css',
    selector: ':root',
    outputReferences: true,
    headerExtra: [
      '',
      'Foundation — raw design scales at :root. Required.',
      'A theme×mode file and a style file are also required to render a Shell.',
    ],
  },
  // Theme × mode builds — each emits color channels (e.g. `--shell-bg-0: 20 9% 7%`)
  // plus the `*-color` aliases (`--shell-bg-0-color: hsl(var(--shell-bg-0))`) at
  // the same selector. The aliases MUST be re-emitted at every theme scope: per
  // W3C CSS Custom Properties Level 1, var() inside a custom-property substitutes
  // at COMPUTED-VALUE TIME at the declaring element and inheritance copies the
  // substituted value. Without redeclaring `--shell-bg-2-color: hsl(var(--shell-bg-2))`
  // at the theme scope, descendants would inherit the alias resolved against the
  // wrong theme's channel values.
  //
  // Empirical guards:
  //   - tests/cascade-invariant.test.ts (build-time CSS-text check)
  //   - examples/ide-demo/e2e/themes.spec.ts (runtime cross-theme assertions)
  {
    name: 'theme-default-dark',
    source: ['tokens/themes/default/dark.json', 'tokens/color-aliases.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'default-dark.css',
    selector: '.shell-theme-default.shell-mode-dark',
    outputReferences: true,
    headerExtra: ['', 'Default theme — dark mode.'],
  },
  {
    name: 'theme-default-light',
    source: ['tokens/themes/default/light.json', 'tokens/color-aliases.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'default-light.css',
    selector: '.shell-theme-default.shell-mode-light',
    outputReferences: true,
    headerExtra: ['', 'Default theme — light mode.'],
  },
  {
    name: 'theme-ocean-dark',
    source: ['tokens/themes/ocean/dark.json', 'tokens/color-aliases.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'ocean-dark.css',
    selector: '.shell-theme-ocean.shell-mode-dark',
    outputReferences: true,
    headerExtra: ['', 'Ocean theme — dark mode.'],
  },
  {
    name: 'theme-ocean-light',
    source: ['tokens/themes/ocean/light.json', 'tokens/color-aliases.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'ocean-light.css',
    selector: '.shell-theme-ocean.shell-mode-light',
    outputReferences: true,
    headerExtra: ['', 'Ocean theme — light mode.'],
  },
  // Style builds.
  //
  // Voyager declares the full baseline-style contract. Its build sources
  // foundation.json (so {space-N} refs resolve) and voyager.json, and the
  // filter limits emission to voyager.json's tokens only — foundation tokens
  // stay at :root, not duplicated under the style scope.
  //
  // The other four styles source [foundation.json, voyager.json, <name>.json].
  // Style Dictionary applies last-source-wins, so the named style's overrides
  // beat Voyager's baseline values for any shared token. The filter emits
  // tokens declared in EITHER voyager.json OR <name>.json — together they form
  // a self-contained component-style surface under .shell-style-<name>. This
  // is what makes "exactly one style class is required" honest: any single
  // style class fully populates the component-style token surface, no second
  // import or class needed.
  //
  // outputReferences: true emits var(--shell-space-N) instead of resolved px,
  // so a consumer rescaling --shell-space-* at any scope automatically rescales
  // the style tokens too.
  {
    name: 'style-voyager',
    source: ['tokens/foundation.json', 'tokens/styles/voyager.json'],
    buildPath: 'src/tokens/styles/',
    destination: 'voyager.css',
    selector: '.shell-style-voyager',
    outputReferences: true,
    filter: (token) => token.filePath.endsWith('styles/voyager.json'),
    headerExtra: [
      '',
      'Voyager — balanced default. Practical, readable, neutral density.',
      'Declares the full baseline-style contract used by every other style.',
    ],
  },
  ...STYLE_VARIANTS.map(([name, intent]) => ({
    name: `style-${name}`,
    source: ['tokens/foundation.json', 'tokens/styles/voyager.json', `tokens/styles/${name}.json`],
    buildPath: 'src/tokens/styles/',
    destination: `${name}.css`,
    selector: `.shell-style-${name}`,
    outputReferences: true,
    filter: (token) =>
      token.filePath.endsWith('styles/voyager.json') ||
      token.filePath.endsWith(`styles/${name}.json`),
    headerExtra: ['', intent],
  })),
];

for (const build of BUILDS) {
  const fileEntry = {
    destination: build.destination,
    format: 'css/variables',
    options: {
      selector: build.selector,
      outputReferences: build.outputReferences ?? false,
      fileHeader: header(build.headerExtra),
    },
  };
  if (build.filter) fileEntry.filter = build.filter;

  const sd = new StyleDictionary({
    source: build.source,
    platforms: {
      css: {
        transforms: CSS_TRANSFORMS,
        buildPath: build.buildPath,
        files: [fileEntry],
      },
    },
    log: { warnings: 'silent', verbosity: 'silent' },
  });
  await sd.buildAllPlatforms();
  console.log(`✓ ${build.buildPath}${build.destination} (${build.name})`);
}
