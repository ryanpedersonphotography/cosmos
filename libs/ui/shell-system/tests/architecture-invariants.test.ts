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
      'useVersionedStorage',
      'useSavedToolConfigurations',
      'usePanelContextMenu',
      // Factories
      'createToolRegistry',
      'composeRegistries',
      'defineTool',
      'defineConfiguration',
      // Types — only types whose presence is contractually load-bearing for
      // a documented seam belong here. `ContextMenuCtx` / `ContextMenuItem`
      // open the Phase 1 type seam on `ToolDescriptor.contextMenu`, so
      // their existence in both `src/index.ts` and `ARCHITECTURE.md` is the
      // contract this test enforces. `PanelContextMenu*` types open the
      // Phase 2a render-prop contract for `<Panel.ContextMenu>`.
      'ContextMenuCtx',
      'ContextMenuItem',
      'PanelContextMenuProps',
      'PanelContextMenuState',
      'PanelContextMenuStatus',
      // Phase 2b default-renderer props — the only exported surface for
      // `<Panel.ContextMenu.Default>` (the compound itself is reachable via
      // `Panel.ContextMenu.Default` so it doesn't need its own named export).
      'PanelContextMenuDefaultProps',
      // Phase 3 — `replaceDockPanel` is a sibling imperative helper to
      // `addDockPanel`, mutating one DockSurface panel in place without
      // losing tab position. Its option/spec types open the contract.
      'replaceDockPanel',
      'ReplaceDockPanelOptions',
      'ReplaceDockPanelSpec',
      // Phase 4 — `useVersionedStorage` is the general-purpose
      // schema-versioned persistence primitive. Its options type opens
      // the migrator/onMigrationFailure contract.
      'VersionedStorageOptions',
      'VersionedStorageUpdater',
      // Icons Phase 1.1 — inline-SVG icon primitives. Eleven decorative
      // affordances drawn against a 16-unit viewBox, sized via the
      // `--shell-icon-size` CSS var (defaulting to `--shell-space-16`) and
      // colored via `currentColor`. `IconProps` is the shared
      // `Omit<SVGAttributes<SVGSVGElement>, 'children'>` shape consumers
      // spread onto any icon component.
      'IconProps',
      'Gear',
      'Kebab',
      'ChevronDown',
      'ChevronRight',
      'Close',
      'Plus',
      'Refresh',
      'DragHandle',
      'Folder',
      'Info',
      'Play',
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

  it('the reference files mentioned in §9 exist', () => {
    const referenceFiles = [
      'examples/starter-workspace/src/catalog.tsx',
      'examples/starter-workspace/src/App.tsx',
      'examples/showcase/src/App.tsx',
    ];
    const missing = referenceFiles.filter((p) => !existsSync(resolve(REPO, p)));
    expect(missing).toEqual([]);
  });

  it('§9 numeric claims match the live filesystem', () => {
    const e2eSpecs = listFiles(resolve(REPO, 'tests/e2e-app/e2e'), (p) => p.endsWith('.spec.ts'));
    const showcaseSrcFiles = listFiles(resolve(REPO, 'examples/showcase/src'), (p) =>
      /\.(ts|tsx)$/.test(p),
    );

    const specCountMatch = ARCHITECTURE.match(/\((\d+) specs\)/);
    expect(specCountMatch, 'ARCHITECTURE.md must contain a "(N specs)" claim').toBeTruthy();
    expect(
      Number(specCountMatch![1]),
      `ARCHITECTURE.md says ${specCountMatch![1]} e2e specs but ${e2eSpecs.length} exist — update the count in §9`,
    ).toBe(e2eSpecs.length);

    const fileCountMatch = ARCHITECTURE.match(/across (\d+) small files/);
    expect(
      fileCountMatch,
      'ARCHITECTURE.md must contain an "across N small files" claim',
    ).toBeTruthy();
    expect(
      Number(fileCountMatch![1]),
      `ARCHITECTURE.md says ${fileCountMatch![1]} showcase files but ${showcaseSrcFiles.length} exist — update the count in §9`,
    ).toBe(showcaseSrcFiles.length);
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

/**
 * Directory boundary invariants — encode the seams that AGENTS.md describes
 * as forbidden patterns. Tests > docs for invariants because they fail loud.
 *
 * Invariants protected:
 *   1. Privacy: examples/* must not import from src/internal/* (tests may).
 *   2. Examples isolation: src/* must not depend on examples/*.
 *   3. DockView containment: only src/dock-surface/*, src/types/*, and tests/**
 *      may import 'dockview-react'.
 *   4. Deep-import discipline: examples must use the package entry
 *      'shell-system', not 'shell-system/src/...' or 'shell-system/dist/...'.
 */

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'test-results',
  'playwright-report',
  '.turbo',
  '.vite',
  'build',
  '.next',
]);

function listSourceFiles(dir: string, predicate: (p: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      out.push(...listSourceFiles(join(dir, entry.name), predicate));
    } else if (entry.isFile() && predicate(join(dir, entry.name))) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

/**
 * Extract every import path from a TS/JS source string. Three patterns:
 *
 *   1. `\bfrom\s+['"]…['"]`  — covers EVERY `from`-bearing form: default,
 *      named, namespace, type, mixed, default+named, and re-exports
 *      (`export { … } from`, `export type { … } from`, `export * from`).
 *      The earlier regex tried to scope the lookahead with `[^;{]*?` and
 *      accidentally excluded named-import forms (the `{` character).
 *   2. `\bimport\s+['"]…['"]` — side-effect imports (`import 'foo';`).
 *      Matches only when an identifier doesn't appear between `import`
 *      and the quote; named/default forms have `{` or an identifier in
 *      that gap and are caught by pattern 1 instead.
 *   3. `\bimport\s*\(\s*['"]…['"]\s*\)` — dynamic `import('…')`.
 *
 * The `m[1]` non-null assertions are safe — each capture group is required.
 * TS narrows pessimistically because RegExpMatchArray indexes are typed as
 * `string | undefined`.
 *
 * Exported as a separate function (vs reading the file directly) so the
 * regression test below can pass synthetic content without disk I/O.
 */
function parseImportPaths(content: string): string[] {
  const paths: string[] = [];
  for (const m of content.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    paths.push(m[1]!);
  }
  for (const m of content.matchAll(/\bimport\s+['"]([^'"]+)['"]/g)) {
    paths.push(m[1]!);
  }
  for (const m of content.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    paths.push(m[1]!);
  }
  return paths;
}

function importPaths(file: string): string[] {
  return parseImportPaths(readFileSync(file, 'utf8'));
}

const isTsLike = (p: string) => /\.(ts|tsx|mts|cts)$/.test(p);

/**
 * Regression test for parseImportPaths — a previous version of this regex
 * silently missed named-import forms (the most common variant), causing
 * the boundary invariants below to pass vacuously. Locking in coverage
 * across every ESM import shape we care about.
 */
describe('parseImportPaths catches every ESM import form', () => {
  const synthetic = [
    "import 'side-effect';",
    "import defaultExport from 'default';",
    "import { named } from 'named';",
    "import { a, b } from 'multi-named';",
    "import type { T } from 'type-only';",
    "import { type T2, value } from 'mixed-type';",
    "import * as ns from 'namespace';",
    "import defaultPlus, { x, y } from 'default-plus-named';",
    "export { foo } from 're-export';",
    "export type { T3 } from 'type-re-export';",
    "export * from 'wildcard-re-export';",
    "const dyn = await import('dynamic');",
  ].join('\n');

  const paths = parseImportPaths(synthetic);
  const expected = [
    'side-effect',
    'default',
    'named',
    'multi-named',
    'type-only',
    'mixed-type',
    'namespace',
    'default-plus-named',
    're-export',
    'type-re-export',
    'wildcard-re-export',
    'dynamic',
  ];

  for (const p of expected) {
    it(`catches the import form that yields '${p}'`, () => {
      expect(paths, `${p} was missed by parseImportPaths`).toContain(p);
    });
  }
});

describe('directory boundary invariants', () => {
  it('examples/* does NOT import from src/internal/* (tests may, examples may not)', () => {
    const violations: string[] = [];
    for (const file of listSourceFiles(resolve(REPO, 'examples'), isTsLike)) {
      for (const path of importPaths(file)) {
        if (
          /shell-system\/src\/internal\b/.test(path) ||
          /\binternal\/(cx|slot|use-splitter)\b/.test(path)
        ) {
          violations.push(`${file}: '${path}'`);
        }
      }
    }
    expect(violations, 'examples must not reach into src/internal').toEqual([]);
  });

  it('src/* never imports from examples/*', () => {
    const violations: string[] = [];
    for (const file of listSourceFiles(resolve(REPO, 'src'), isTsLike)) {
      for (const path of importPaths(file)) {
        if (/\bexamples\b/.test(path)) {
          violations.push(`${file}: '${path}'`);
        }
      }
    }
    expect(violations, 'src must not depend on examples').toEqual([]);
  });

  it('dockview-react is imported only from src/dock-surface/*, src/types/*, or tests/**', () => {
    const allowedPrefixes = [
      `${resolve(REPO, 'src/dock-surface')}/`,
      `${resolve(REPO, 'src/types')}/`,
      `${resolve(REPO, 'tests')}/`,
    ];
    const violations: string[] = [];
    const candidates = [
      ...listSourceFiles(resolve(REPO, 'src'), isTsLike),
      ...listSourceFiles(resolve(REPO, 'tests'), isTsLike),
    ];
    for (const file of candidates) {
      for (const path of importPaths(file)) {
        if (path === 'dockview-react' || path.startsWith('dockview-react/')) {
          if (!allowedPrefixes.some((prefix) => file.startsWith(prefix))) {
            violations.push(`${file} imports '${path}' outside the allowlist`);
          }
        }
      }
    }
    expect(
      violations,
      'dockview-react access is contained to dock-surface, types, and tests',
    ).toEqual([]);
  });

  it("examples use the package entry 'shell-system', never deep-import src/ or dist/", () => {
    const violations: string[] = [];
    for (const file of listSourceFiles(resolve(REPO, 'examples'), isTsLike)) {
      for (const path of importPaths(file)) {
        if (/^shell-system\/(src|dist)\//.test(path)) {
          violations.push(`${file}: '${path}'`);
        }
      }
    }
    expect(violations, "examples must use 'shell-system' package entry, not deep imports").toEqual(
      [],
    );
  });

  it('examples may import dockview-react structural CSS only, never React APIs', () => {
    // Examples talk to DockView through shell-system's <DockSurface> adapter.
    // The only legitimate dockview-react import in consumer code is the
    // third-party structural CSS (required for DockSurface to render).
    // Anything else — `from 'dockview-react'`, `from 'dockview-react/foo'` —
    // is a containment leak.
    const STRUCTURAL_CSS = 'dockview-react/dist/styles/dockview.css';
    const violations: string[] = [];
    for (const file of listSourceFiles(resolve(REPO, 'examples'), isTsLike)) {
      for (const path of importPaths(file)) {
        const isDockview = path === 'dockview-react' || path.startsWith('dockview-react/');
        if (isDockview && path !== STRUCTURAL_CSS) {
          violations.push(`${file}: '${path}'`);
        }
      }
    }
    expect(
      violations,
      'examples may import dockview-react structural CSS only; use shell-system primitives for React APIs',
    ).toEqual([]);
  });
});

/**
 * Generated-doc freshness — turns "docs go stale silently" into a CI failure.
 *
 * The generator is `scripts/build-docs.mjs`. Its `generate()` export is
 * side-effect-free (no file writes); only the script's CLI guard writes.
 * This test imports `generate()`, produces the markdown bodies in-memory,
 * and asserts byte-equality with the committed files. If a public export
 * changes without `pnpm docs` being re-run, this test fails loudly with
 * an actionable message.
 */
describe('generated docs are up to date', () => {
  it('docs/feature-map.md and docs/public-api.md match a fresh `pnpm docs` run', async () => {
    const { generate } = await import('../scripts/build-docs.mjs');
    const { featureMap, publicApi } = generate();
    const committedFeature = readFileSync(resolve(REPO, 'docs/feature-map.md'), 'utf8');
    const committedPublic = readFileSync(resolve(REPO, 'docs/public-api.md'), 'utf8');
    expect(featureMap, 'docs/feature-map.md is stale — run `pnpm docs` to regenerate.').toBe(
      committedFeature,
    );
    expect(publicApi, 'docs/public-api.md is stale — run `pnpm docs` to regenerate.').toBe(
      committedPublic,
    );
  });
});
