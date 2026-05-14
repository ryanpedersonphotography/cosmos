import StyleDictionary from 'style-dictionary';

/**
 * Programmatic Style Dictionary build.
 *
 * Theming has three orthogonal axes:
 *   Style  × Theme  × Mode
 *   default ember     dark   ← baseline (no class)
 *   manhattan default light  ← additive classes
 *           ocean
 *
 * Each output is a separate CSS file with the appropriate selector.
 * Consumers compose via classes on any ancestor element:
 *   <html class="shell-style-manhattan shell-theme-ocean shell-light">
 */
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
 *   source: which JSON files compose this build
 *   buildPath: output directory (relative to repo root)
 *   destination: output filename
 *   selector: CSS selector for the variable block
 *   outputReferences: preserve var() references in output (cheap to enable)
 */
const BUILDS = [
  {
    name: 'baseline',
    source: [
      'tokens/base.json',
      'tokens/styles/default.json',
      'tokens/themes/default/dark.json',
      'tokens/color-base.json',
    ],
    buildPath: 'src/tokens/',
    destination: 'tokens.css',
    selector: ':root',
    outputReferences: true,
    headerExtra: [
      '',
      'Baseline: default style + default theme + dark mode.',
      'Override at :root or any scope to re-theme.',
    ],
  },
  {
    name: 'theme-default-light',
    // color-base.json must be included so the `*-color` aliases re-resolve at
    // this selector's scope. Per W3C CSS Custom Properties Level 1, var()
    // inside custom-property values substitutes at COMPUTED-VALUE TIME at
    // the declaring element, and inheritance copies the substituted value.
    // Without redeclaring `--shell-bg-2-color: hsl(var(--shell-bg-2))` here,
    // descendants of a non-root theme/mode class would inherit the root-baked
    // color even when --shell-bg-2 is overridden at their scope.
    // Empirical guards:
    //   - tests/cascade-invariant.test.ts (build-time CSS-text check)
    //   - examples/ide-demo/e2e/themes.spec.ts (runtime split-across-ancestors)
    source: ['tokens/themes/default/light.json', 'tokens/color-base.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'default-light.css',
    selector: ':root.shell-light, .shell-light',
    outputReferences: true,
    headerExtra: [
      '',
      'Default theme — light mode. Apply `.shell-light` on <html>, <body>, or any subtree.',
    ],
  },
  {
    name: 'theme-ocean-dark',
    source: ['tokens/themes/ocean/dark.json', 'tokens/color-base.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'ocean-dark.css',
    selector: ':root.shell-theme-ocean, .shell-theme-ocean',
    outputReferences: true,
    headerExtra: [
      '',
      'Ocean theme — dark mode. Apply `.shell-theme-ocean` on <html>, <body>, or any subtree.',
    ],
  },
  {
    name: 'theme-ocean-light',
    source: ['tokens/themes/ocean/light.json', 'tokens/color-base.json'],
    buildPath: 'src/tokens/themes/',
    destination: 'ocean-light.css',
    selector:
      '.shell-theme-ocean.shell-light, ' +
      '.shell-theme-ocean .shell-light, ' +
      '.shell-light .shell-theme-ocean',
    outputReferences: true,
    headerExtra: [
      '',
      'Ocean theme — light mode. Both `.shell-theme-ocean` and `.shell-light`',
      'must be active in the same ancestor chain (compound on one element,',
      'or split across ancestors in either order).',
    ],
  },
  {
    name: 'style-manhattan',
    // base.json is loaded so {space-*} references in manhattan.json resolve to
    // var(--shell-space-*). The filter limits emission to ONLY tokens declared
    // in manhattan.json — base tokens stay where they are (in tokens.css at
    // :root). outputReferences: true emits var(--shell-space-N) instead of
    // baking the resolved px value, so a consumer rescaling --shell-space-* at
    // any scope automatically rescales Manhattan.
    source: ['tokens/base.json', 'tokens/styles/manhattan.json'],
    buildPath: 'src/tokens/styles/',
    destination: 'manhattan.css',
    selector: ':root.shell-style-manhattan, .shell-style-manhattan',
    outputReferences: true,
    filter: (token) => token.filePath.endsWith('styles/manhattan.json'),
    headerExtra: [
      '',
      'Manhattan style — sharp, dense, grid-like, heavier tracking, flat.',
      'Apply `.shell-style-manhattan` on <html>, <body>, or any subtree.',
    ],
  },
  {
    name: 'style-soho',
    // Same pattern as Manhattan — base.json loaded for reference resolution,
    // filter limits emission to soho.json tokens only.
    source: ['tokens/base.json', 'tokens/styles/soho.json'],
    buildPath: 'src/tokens/styles/',
    destination: 'soho.css',
    selector: ':root.shell-style-soho, .shell-style-soho',
    outputReferences: true,
    filter: (token) => token.filePath.endsWith('styles/soho.json'),
    headerExtra: [
      '',
      'SoHo style — softer radii, airier chrome. Counter-direction to Manhattan.',
      'Apply `.shell-style-soho` on <html>, <body>, or any subtree.',
    ],
  },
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
  // Per-file filter limits emission to a subset of the loaded tokens. Used by
  // style builds to load base.json (so {space-*} refs resolve) without
  // re-emitting the whole base token surface — only the style overrides.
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
