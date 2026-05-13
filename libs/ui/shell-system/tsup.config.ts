import { defineConfig } from 'tsup';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const TOKEN_CSS: Array<[string, string]> = [
  ['src/tokens/tokens.css', 'dist/tokens.css'],
  ['src/tokens/dockview-theme.css', 'dist/dockview-theme.css'],
];

const PRIMITIVE_CSS: string[] = [
  'src/panel/panel.css',
  'src/toolbar/toolbar.css',
  'src/splitter/splitter.css',
  'src/shell/shell.css',
  'src/split-surface/split-surface.css',
  'src/dock-surface/dock-surface.css',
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
      writeFileSync('dist/styles.css', parts.join('\n\n') + '\n');
    }
  },
});
