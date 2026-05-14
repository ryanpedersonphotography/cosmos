import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Cascade-fix invariant — every theme/mode CSS output must re-emit the
 * `*-color` aliases via `var()` references at its own scope, not bake the
 * resolved root values. Per W3C CSS Custom Properties Level 1, custom-
 * property values substitute `var()` at computed-value time, and
 * inheritance copies the substituted value — so a descendant matched only
 * by `.shell-theme-ocean` would otherwise see the root-baked default-dark
 * color even when its own `--shell-bg-2` is overridden.
 *
 * Runtime proof: examples/ide-demo/e2e/themes.spec.ts (split-across-
 * ancestors). This test is the fast pre-flight that catches the build
 * regression cheaper than spinning up Playwright.
 */

const ROOT = resolve(__dirname, '..');

const SCOPES = [
  'src/tokens/themes/default-light.css',
  'src/tokens/themes/ocean-dark.css',
  'src/tokens/themes/ocean-light.css',
];

const ALIASES: { alias: string; channel: string }[] = [
  { alias: '--shell-bg-2-color', channel: '--shell-bg-2' },
  { alias: '--shell-bg-3-color', channel: '--shell-bg-3' },
  { alias: '--shell-fg-color', channel: '--shell-fg' },
  { alias: '--shell-border-color', channel: '--shell-border' },
];

describe('cascade fix — *-color aliases re-emit at every theme/mode scope', () => {
  beforeAll(() => {
    if (SCOPES.some((f) => !existsSync(resolve(ROOT, f)))) {
      execSync('pnpm tokens', { cwd: ROOT, stdio: 'inherit' });
    }
  }, 60_000);

  for (const scope of SCOPES) {
    describe(scope, () => {
      let css: string;
      beforeAll(() => {
        css = readFileSync(resolve(ROOT, scope), 'utf8');
      });

      for (const { alias, channel } of ALIASES) {
        it(`re-emits ${alias} as hsl(var(${channel}))`, () => {
          const re = new RegExp(
            `${alias.replace(/-/g, '\\-')}\\s*:\\s*hsl\\(var\\(${channel.replace(/-/g, '\\-')}\\)`,
          );
          expect(css, `${scope}: must re-emit ${alias}`).toMatch(re);
        });
      }
    });
  }
});
