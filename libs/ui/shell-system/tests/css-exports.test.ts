import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Smoke test: verify the build pipeline produces the three public CSS
 * artifacts and that package.json exposes each via the `exports` map.
 *
 * Background: tsup writes dist/styles.css via its onSuccess hook in addition
 * to dist/tokens.css and dist/dockview-theme.css. Because this package has an
 * `exports` map, Node's ESM resolver is strict — any CSS not declared there is
 * unreachable to consumers (`import "shell-system/styles.css"` would throw
 * ERR_PACKAGE_PATH_NOT_EXPORTED). This test guards against that regression.
 */

const ROOT = resolve(__dirname, '..');
const DIST = resolve(ROOT, 'dist');

const STYLES_CSS = resolve(DIST, 'styles.css');
const TOKENS_CSS = resolve(DIST, 'tokens.css');
const DOCKVIEW_CSS = resolve(DIST, 'dockview-theme.css');
const DEFAULT_LIGHT_CSS = resolve(DIST, 'themes/default-light.css');
const OCEAN_DARK_CSS = resolve(DIST, 'themes/ocean-dark.css');
const OCEAN_LIGHT_CSS = resolve(DIST, 'themes/ocean-light.css');
const STYLE_VOYAGER_CSS = resolve(DIST, 'styles/voyager.css');
const STYLE_NAUTILUS_CSS = resolve(DIST, 'styles/nautilus.css');
const STYLE_MEADOW_CSS = resolve(DIST, 'styles/meadow.css');
const STYLE_OBSERVATORY_CSS = resolve(DIST, 'styles/observatory.css');
const STYLE_LANTERN_CSS = resolve(DIST, 'styles/lantern.css');

function readNonEmpty(path: string): string {
  expect(existsSync(path), `expected build artifact: ${path}`).toBe(true);
  const size = statSync(path).size;
  expect(size, `expected ${path} to be non-empty`).toBeGreaterThan(0);
  return readFileSync(path, 'utf8');
}

describe('public CSS exports', () => {
  beforeAll(() => {
    const artifacts = [
      STYLES_CSS,
      TOKENS_CSS,
      DOCKVIEW_CSS,
      DEFAULT_LIGHT_CSS,
      OCEAN_DARK_CSS,
      OCEAN_LIGHT_CSS,
      STYLE_VOYAGER_CSS,
      STYLE_NAUTILUS_CSS,
      STYLE_MEADOW_CSS,
      STYLE_OBSERVATORY_CSS,
      STYLE_LANTERN_CSS,
    ];
    if (artifacts.some((p) => !existsSync(p))) {
      execSync('pnpm build', { cwd: ROOT, stdio: 'inherit' });
    }
  }, 120_000);

  it('produces dist/tokens.css with the shell token palette', () => {
    const css = readNonEmpty(TOKENS_CSS);
    expect(css).toMatch(/--shell-bg-0\s*:/);
    expect(css).toMatch(/--shell-accent\s*:/);
  });

  it('produces dist/styles.css concatenating the primitive component CSS', () => {
    const css = readNonEmpty(STYLES_CSS);
    expect(css).toContain('.shell-panel');
    expect(css).toContain('.shell-toolbar');
    expect(css).toContain('.shell-splitter-handle');
  });

  it('produces dist/dockview-theme.css mapping --dv-* onto shell tokens', () => {
    const css = readNonEmpty(DOCKVIEW_CSS);
    expect(css).toContain('.shell-dockview-theme');
    expect(css).toMatch(/--dv-[a-z-]+\s*:/);
  });

  it('produces dist/themes/default-light.css with the .shell-light selector', () => {
    const css = readNonEmpty(DEFAULT_LIGHT_CSS);
    expect(css).toContain('.shell-light');
    expect(css).toMatch(/--shell-bg-0\s*:/);
  });

  it('produces dist/themes/ocean-dark.css with the .shell-theme-ocean selector', () => {
    const css = readNonEmpty(OCEAN_DARK_CSS);
    expect(css).toContain('.shell-theme-ocean');
    expect(css).toMatch(/--shell-accent\s*:/);
  });

  it('produces dist/themes/ocean-light.css with the compound selector', () => {
    const css = readNonEmpty(OCEAN_LIGHT_CSS);
    expect(css).toContain('.shell-theme-ocean.shell-light');
  });

  it('produces dist/styles/voyager.css (no-op explicit baseline)', () => {
    const css = readNonEmpty(STYLE_VOYAGER_CSS);
    expect(css).toContain('.shell-style-voyager');
    // Voyager's selector re-emits the baseline radii so the explicit class
    // matches the no-class baseline byte-for-byte at use time.
    expect(css).toMatch(/--shell-radius-input\s*:\s*3px/);
  });

  it('produces dist/styles/nautilus.css with the .shell-style-nautilus selector', () => {
    const css = readNonEmpty(STYLE_NAUTILUS_CSS);
    expect(css).toContain('.shell-style-nautilus');
    expect(css).toMatch(/--shell-radius-input\s*:\s*0/);
  });

  it('produces dist/styles/meadow.css with the .shell-style-meadow selector', () => {
    const css = readNonEmpty(STYLE_MEADOW_CSS);
    expect(css).toContain('.shell-style-meadow');
    expect(css).toMatch(/--shell-radius-input\s*:\s*6px/);
  });

  it('produces dist/styles/observatory.css with the .shell-style-observatory selector', () => {
    const css = readNonEmpty(STYLE_OBSERVATORY_CSS);
    expect(css).toContain('.shell-style-observatory');
    // Observatory: sharp + airy. Sharp radii + signature wide letter-spacing.
    expect(css).toMatch(/--shell-radius-input\s*:\s*0/);
    expect(css).toMatch(/--shell-letter-spacing-header\s*:\s*0\.06em/);
  });

  it('produces dist/styles/lantern.css with the .shell-style-lantern selector', () => {
    const css = readNonEmpty(STYLE_LANTERN_CSS);
    expect(css).toContain('.shell-style-lantern');
    // Lantern: soft + dense, workbench. Softer radii + thicker dividers.
    expect(css).toMatch(/--shell-radius-input\s*:\s*4px/);
    expect(css).toMatch(/--shell-divider-size\s*:\s*2px/);
  });

  it('declares every public CSS in package.json `exports`', () => {
    const pkgPath = resolve(ROOT, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
      exports?: Record<string, unknown>;
    };
    expect(pkg.exports, 'package.json must declare an exports map').toBeTruthy();
    const exports = pkg.exports!;

    expect(exports['./styles.css']).toBe('./dist/styles.css');
    expect(exports['./tokens.css']).toBe('./dist/tokens.css');
    expect(exports['./dockview-theme.css']).toBe('./dist/dockview-theme.css');
    expect(exports['./themes/default-light.css']).toBe('./dist/themes/default-light.css');
    expect(exports['./themes/ocean-dark.css']).toBe('./dist/themes/ocean-dark.css');
    expect(exports['./themes/ocean-light.css']).toBe('./dist/themes/ocean-light.css');
    expect(exports['./styles/voyager.css']).toBe('./dist/styles/voyager.css');
    expect(exports['./styles/nautilus.css']).toBe('./dist/styles/nautilus.css');
    expect(exports['./styles/meadow.css']).toBe('./dist/styles/meadow.css');
    expect(exports['./styles/observatory.css']).toBe('./dist/styles/observatory.css');
    expect(exports['./styles/lantern.css']).toBe('./dist/styles/lantern.css');
    // Old export paths are GONE — assert their absence as part of the rename contract.
    expect(exports['./styles/manhattan.css']).toBeUndefined();
    expect(exports['./styles/soho.css']).toBeUndefined();
  });
});
