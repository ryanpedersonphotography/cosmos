import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO = resolve(__dirname, '..');
const ARCHITECTURE = readFileSync(resolve(REPO, 'ARCHITECTURE.md'), 'utf8');
const INDEX_TS = readFileSync(resolve(REPO, 'src/index.ts'), 'utf8');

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
      'src/tokens/tokens.css',
      'src/tokens/themes/default-light.css',
      'src/tokens/themes/ocean-dark.css',
      'src/tokens/themes/ocean-light.css',
      'src/tokens/styles/manhattan.css',
      'src/tokens/styles/soho.css',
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
