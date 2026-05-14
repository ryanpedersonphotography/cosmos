import StyleDictionary from 'style-dictionary';

/**
 * Programmatic Style Dictionary build.
 *
 * Theming has three orthogonal axes:
 *   Style       × Theme   × Mode
 *   voyager       default   dark   ← baseline (no class — voyager + default + dark)
 *   nautilus      ocean     light  ← additive classes
 *   meadow
 *   observatory
 *   lantern
 *
 * Style sits in a 5-cell matrix:
 *                Sharp         Soft
 *   Dense        Nautilus      Lantern
 *   Airy         Observatory   Meadow
 *   Balanced     Voyager (center)
 *
 * Each output is a separate CSS file with the appropriate selector.
 * Consumers compose via classes on any ancestor element:
 *   <html class="shell-style-nautilus shell-theme-ocean shell-light">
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
      'tokens/styles/voyager.json',
      'tokens/themes/default/dark.json',
      'tokens/color-base.json',
    ],
    buildPath: 'src/tokens/',
    destination: 'tokens.css',
    selector: ':root',
    outputReferences: true,
    headerExtra: [
      '',
      'Baseline: Voyager style + default theme + dark mode.',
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
  // Style builds — data-driven. Each entry compiles `tokens/styles/<name>.json`
  // (with `base.json` loaded for {space-*} reference resolution) into a
  // standalone CSS file scoped to `.shell-style-<name>`. The per-file filter
  // limits emission to ONLY tokens declared in the style JSON, so base tokens
  // stay where they belong (in tokens.css at :root) and the style file is small.
  // outputReferences: true emits var(--shell-space-N) instead of resolved px,
  // so a consumer rescaling --shell-space-* at any scope automatically rescales
  // the styles too.
  //
  // Voyager is the baseline style — its values already feed `tokens.css` via
  // the `baseline` build above. The voyager.css file emitted here is a no-op
  // explicit baseline: applying `.shell-style-voyager` produces the same
  // computed styles as applying no class. Useful for consumers that want every
  // axis explicit in the markup.
  ...[
    ['voyager', 'Voyager — balanced default. Practical, readable, neutral density.'],
    ['nautilus', 'Nautilus — instrument-panel, compact, precise. Sharp + dense.'],
    ['meadow', 'Meadow — calm, open, gentle. Soft + airy. Counter to Nautilus.'],
    ['observatory', 'Observatory — scientific, gridded, data-focused. Sharp + airy.'],
    ['lantern', 'Lantern — layered, warm-workbench. Soft + dense. Counter to Observatory.'],
  ].map(([name, intent]) => ({
    name: `style-${name}`,
    source: ['tokens/base.json', `tokens/styles/${name}.json`],
    buildPath: 'src/tokens/styles/',
    destination: `${name}.css`,
    selector: `:root.shell-style-${name}, .shell-style-${name}`,
    outputReferences: true,
    filter: (token) => token.filePath.endsWith(`styles/${name}.json`),
    headerExtra: ['', intent, `Apply \`.shell-style-${name}\` on <html>, <body>, or any subtree.`],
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
