import { defineConfig } from 'tsup';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const TOKEN_CSS: Array<[string, string]> = [
  // Baseline — default style + default theme + dark mode @ :root. Stays at the
  // top level because it carries the full token surface (space/size/type/dur/
  // colors), not just channel overrides.
  ['src/tokens/tokens.css', 'dist/tokens.css'],
  // Dockview theme bridge.
  ['src/tokens/dockview-theme.css', 'dist/dockview-theme.css'],
  // Theme × mode overrides — all live under themes/ for symmetric naming.
  ['src/tokens/themes/default-light.css', 'dist/themes/default-light.css'],
  ['src/tokens/themes/ocean-dark.css', 'dist/themes/ocean-dark.css'],
  ['src/tokens/themes/ocean-light.css', 'dist/themes/ocean-light.css'],
  // Style axis — five styles in a sharp×dense / sharp×airy / soft×dense /
  // soft×airy / balanced matrix. Voyager is the no-op explicit baseline.
  ['src/tokens/styles/voyager.css', 'dist/styles/voyager.css'],
  ['src/tokens/styles/nautilus.css', 'dist/styles/nautilus.css'],
  ['src/tokens/styles/meadow.css', 'dist/styles/meadow.css'],
  ['src/tokens/styles/observatory.css', 'dist/styles/observatory.css'],
  ['src/tokens/styles/lantern.css', 'dist/styles/lantern.css'],
];

const PRIMITIVE_CSS: string[] = [
  'src/panel/panel.css',
  'src/toolbar/toolbar.css',
  'src/splitter/splitter.css',
  'src/shell/shell.css',
  'src/split-surface/split-surface.css',
  'src/dock-surface/dock-surface.css',
  'src/tool-catalog/add-tool-menu.css',
];

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  target: 'es2022',
  outDir: 'dist',
  external: ['react', 'react-dom'],
  async onSuccess() {
    for (const [from, to] of TOKEN_CSS) {
      if (existsSync(from)) {
        mkdirSync(dirname(to), { recursive: true });
        copyFileSync(from, to);
      }
    }
    const parts = PRIMITIVE_CSS.filter(existsSync).map((p) => {
      const body = readFileSync(p, 'utf8').trimEnd();
      const rel = p.replace(/^src\//, '');
      return `/* ── ${rel} ──────────────────────────────────────────── */\n${body}`;
    });
    if (parts.length > 0) {
      mkdirSync('dist', { recursive: true });
      writeFileSync('dist/styles.css', `${parts.join('\n\n')}\n`);
    }
  },
});
