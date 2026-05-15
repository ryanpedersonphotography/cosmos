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
 * by a different theme scope would otherwise inherit the baked colors of
 * whichever theme happens to live at :root.
 *
 * Under the post-refactor contract, default-dark is no longer the implicit
 * :root baseline — it's a scoped class like every other theme×mode pair.
 * All four scopes use the same-element compound selector
 * `.shell-theme-X.shell-mode-Y` (no split-across-ancestors, no
 * `:root.X, .X` dual form).
 */

const ROOT = resolve(__dirname, '..');

const SCOPES: { file: string; theme: string; mode: string }[] = [
  { file: 'src/tokens/themes/default-dark.css', theme: 'default', mode: 'dark' },
  { file: 'src/tokens/themes/default-light.css', theme: 'default', mode: 'light' },
  { file: 'src/tokens/themes/ocean-dark.css', theme: 'ocean', mode: 'dark' },
  { file: 'src/tokens/themes/ocean-light.css', theme: 'ocean', mode: 'light' },
];

const ALIASES: { alias: string; channel: string }[] = [
  { alias: '--shell-bg-2-color', channel: '--shell-bg-2' },
  { alias: '--shell-bg-3-color', channel: '--shell-bg-3' },
  { alias: '--shell-fg-color', channel: '--shell-fg' },
  { alias: '--shell-border-color', channel: '--shell-border' },
];

describe('cascade fix — *-color aliases re-emit at every theme/mode scope', () => {
  beforeAll(() => {
    if (SCOPES.some(({ file }) => !existsSync(resolve(ROOT, file)))) {
      execSync('pnpm tokens', { cwd: ROOT, stdio: 'inherit' });
    }
  }, 60_000);

  for (const { file, theme, mode } of SCOPES) {
    describe(file, () => {
      let css: string;
      beforeAll(() => {
        css = readFileSync(resolve(ROOT, file), 'utf8');
      });

      it(`uses the same-element compound selector .shell-theme-${theme}.shell-mode-${mode}`, () => {
        expect(css).toContain(`.shell-theme-${theme}.shell-mode-${mode}`);
      });

      for (const { alias, channel } of ALIASES) {
        it(`re-emits ${alias} as hsl(var(${channel}))`, () => {
          const re = new RegExp(
            `${alias.replace(/-/g, '\\-')}\\s*:\\s*hsl\\(var\\(${channel.replace(/-/g, '\\-')}\\)`,
          );
          expect(css, `${file}: must re-emit ${alias}`).toMatch(re);
        });
      }
    });
  }
});
