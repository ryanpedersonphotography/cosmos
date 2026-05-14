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
const LIGHT_CSS = resolve(DIST, 'light.css');
const OCEAN_DARK_CSS = resolve(DIST, 'themes/ocean.css');
const OCEAN_LIGHT_CSS = resolve(DIST, 'themes/ocean-light.css');
const STYLE_MANHATTAN_CSS = resolve(DIST, 'styles/manhattan.css');
const STYLE_SOHO_CSS = resolve(DIST, 'styles/soho.css');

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
      LIGHT_CSS,
      OCEAN_DARK_CSS,
      OCEAN_LIGHT_CSS,
      STYLE_MANHATTAN_CSS,
      STYLE_SOHO_CSS,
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

  it('produces dist/light.css with the .shell-light selector', () => {
    const css = readNonEmpty(LIGHT_CSS);
    expect(css).toContain('.shell-light');
    expect(css).toMatch(/--shell-bg-0\s*:/);
  });

  it('produces dist/themes/ocean.css with the .shell-theme-ocean selector', () => {
    const css = readNonEmpty(OCEAN_DARK_CSS);
    expect(css).toContain('.shell-theme-ocean');
    expect(css).toMatch(/--shell-accent\s*:/);
  });

  it('produces dist/themes/ocean-light.css with the compound selector', () => {
    const css = readNonEmpty(OCEAN_LIGHT_CSS);
    expect(css).toContain('.shell-theme-ocean.shell-light');
  });

  it('produces dist/styles/manhattan.css with the .shell-style-manhattan selector', () => {
    const css = readNonEmpty(STYLE_MANHATTAN_CSS);
    expect(css).toContain('.shell-style-manhattan');
    expect(css).toMatch(/--shell-radius-input\s*:\s*0/);
  });

  it('produces dist/styles/soho.css with the .shell-style-soho selector', () => {
    const css = readNonEmpty(STYLE_SOHO_CSS);
    expect(css).toContain('.shell-style-soho');
    expect(css).toMatch(/--shell-radius-input\s*:\s*6px/);
  });

  it('declares every public CSS in package.json `exports`', () => {
    const pkgPath = resolve(ROOT, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
      exports?: Record<string, unknown>;
    };
    expect(pkg.exports, 'package.json must declare an exports map').toBeTruthy();
    const exports = pkg.exports as Record<string, unknown>;

    expect(exports['./styles.css']).toBe('./dist/styles.css');
    expect(exports['./tokens.css']).toBe('./dist/tokens.css');
    expect(exports['./light.css']).toBe('./dist/light.css');
    expect(exports['./dockview-theme.css']).toBe('./dist/dockview-theme.css');
    expect(exports['./themes/ocean.css']).toBe('./dist/themes/ocean.css');
    expect(exports['./themes/ocean-light.css']).toBe('./dist/themes/ocean-light.css');
    expect(exports['./styles/manhattan.css']).toBe('./dist/styles/manhattan.css');
    expect(exports['./styles/soho.css']).toBe('./dist/styles/soho.css');
  });
});
