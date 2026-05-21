import { defineConfig } from 'tsup';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const TOKEN_CSS: Array<[string, string]> = [
  // Foundation — raw design scales only (space/font/motion/z/radius-pill) @ :root.
  // No theme, no mode, no style. An unclassed Shell gets foundation tokens but
  // neither colors nor a component-style contract.
  ['src/tokens/foundation.css', 'dist/foundation.css'],
  // Dockview theme bridge.
  ['src/tokens/dockview-theme.css', 'dist/dockview-theme.css'],
  // Theme × mode — 4 files, same-element compound selectors
  // (.shell-theme-X.shell-mode-Y). Carries color channels + *-color aliases only.
  ['src/tokens/themes/default-dark.css', 'dist/themes/default-dark.css'],
  ['src/tokens/themes/default-light.css', 'dist/themes/default-light.css'],
  ['src/tokens/themes/ocean-dark.css', 'dist/themes/ocean-dark.css'],
  ['src/tokens/themes/ocean-light.css', 'dist/themes/ocean-light.css'],
  // Style axis — 5 self-contained component-style files. Each .shell-style-X
  // class fully populates the component-style token surface (radii, sizes,
  // paddings, text scale, weights, tracking, opacity). Voyager is the explicit
  // baseline; the other four are sourced with voyager.json so non-Voyager files
  // also carry the full surface (Voyager values + per-style overrides).
  ['src/tokens/styles/voyager.css', 'dist/styles/voyager.css'],
  ['src/tokens/styles/nautilus.css', 'dist/styles/nautilus.css'],
  ['src/tokens/styles/meadow.css', 'dist/styles/meadow.css'],
  ['src/tokens/styles/observatory.css', 'dist/styles/observatory.css'],
  ['src/tokens/styles/lantern.css', 'dist/styles/lantern.css'],
];

const PRIMITIVE_CSS: string[] = [
  'src/panel/panel.css',
  'src/panel/panel-context-menu-default.css',
  'src/toolbar/toolbar.css',
  'src/splitter/splitter.css',
  'src/shell/shell.css',
  'src/split-surface/split-surface.css',
  'src/dock-surface/dock-surface.css',
  'src/tool-catalog/add-tool-menu.css',
  'src/icons/icons.css',
  'src/toast/toaster.css',
  'src/dialog/dialog.css',
  'src/tooltip/tooltip.css',
];

function assertFilesExist(paths: string[], label: string): void {
  const missing = paths.filter((path) => !existsSync(path));
  if (missing.length > 0) {
    throw new Error(`Missing ${label}: ${missing.join(', ')}`);
  }
}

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
    assertFilesExist(
      TOKEN_CSS.map(([from]) => from),
      'token CSS artifacts',
    );
    assertFilesExist(PRIMITIVE_CSS, 'primitive CSS sources');

    for (const [from, to] of TOKEN_CSS) {
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(from, to);
    }
    const parts = PRIMITIVE_CSS.map((p) => {
      const body = readFileSync(p, 'utf8').trimEnd();
      const rel = p.replace(/^src\//, '');
      return `/* ── ${rel} ──────────────────────────────────────────── */\n${body}`;
    });
    mkdirSync('dist', { recursive: true });
    writeFileSync('dist/components.css', `${parts.join('\n\n')}\n`);

    // Bundled starter preset — one import covering the canonical default surface.
    // Granular imports remain available for advanced layering. DockView's
    // structural CSS is NOT included; consumers import it directly from
    // `dockview-react/dist/styles/dockview.css` since we don't own that file.
    const PRESET_PARTS = [
      'dist/foundation.css',
      'dist/components.css',
      'dist/themes/default-dark.css',
      'dist/themes/default-light.css',
      'dist/styles/voyager.css',
      'dist/dockview-theme.css',
    ];
    assertFilesExist(PRESET_PARTS, 'preset CSS parts');
    const presetBody = PRESET_PARTS.map((p) => {
      const body = readFileSync(p, 'utf8').trimEnd();
      const rel = p.replace(/^dist\//, '');
      return `/* ── ${rel} ──────────────────────────────────────────── */\n${body}`;
    }).join('\n\n');
    writeFileSync(
      'dist/preset.css',
      '/* shell-system/preset.css — starter-friendly bundle.\n' +
        ' * Granular imports remain available for advanced layering.\n' +
        ' * Pair with: import "dockview-react/dist/styles/dockview.css";\n' +
        ' */\n\n' +
        presetBody +
        '\n',
    );
  },
});
