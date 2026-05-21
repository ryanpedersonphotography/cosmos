# Vite 6 Reference (React 19 + NX)

> Version: Vite 6.x | React: 19 | Plugin: @vitejs/plugin-react
> Cosmos context: All libs and the main app use vite.config.mts via @nx/vite.

---

## vite.config.mts Structure (NX Pattern)

```ts
/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';

export default defineConfig(() => ({
  root: import.meta.dirname,           // Vite 6: use import.meta.dirname (not __dirname)
  cacheDir: '../../node_modules/.vite/apps/my-app',

  server: {
    port: 4200,
    host: 'localhost',
  },

  preview: {
    port: 4200,
    host: 'localhost',
  },

  plugins: [
    react(),                            // @vitejs/plugin-react (SWC or Babel)
    nxViteTsPaths(),                    // Resolves NX workspace tsconfig paths
    nxCopyAssetsPlugin(['*.md']),        // Copies non-code assets to dist
  ],

  build: {
    outDir: '../../dist/apps/my-app',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },

  test: {                               // Vitest config inline
    name: 'my-app',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    passWithNoTests: true,
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/my-app',
      provider: 'v8' as const,
    },
  },
}));
```

---

## Build Optimization

### manualChunks (Object Syntax)

```ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'vendor-react': ['react', 'react-dom', 'react-router-dom'],
        'vendor-ui': ['dockview-react', '@xyflow/react'],
        'vendor-utils': ['zod', 'zustand', 'immer'],
      },
    },
  },
}
```

### manualChunks (Function Syntax)

```ts
build: {
  rollupOptions: {
    output: {
      manualChunks(id: string) {
        if (id.includes('node_modules/react')) return 'vendor-react';
        if (id.includes('node_modules/@xyflow')) return 'vendor-xyflow';
        if (id.includes('node_modules/dockview')) return 'vendor-dockview';
      },
    },
  },
}
```

### advancedChunks (Vite 6 — regex-based)

```ts
build: {
  rollupOptions: {
    output: {
      advancedChunks: {
        groups: [
          { name: 'vendor-react', test: /react|react-dom/, priority: 10 },
          { name: 'vendor-ui',    test: /dockview|xyflow/, priority: 5 },
        ],
      },
    },
  },
}
```

### Other Build Options

```ts
build: {
  chunkSizeWarningLimit: 500,          // kB threshold (default 500)
  target: 'esnext',                     // or 'es2022'
  minify: 'esbuild',                   // 'esbuild' (default) | 'terser' | false
  sourcemap: true,                      // boolean | 'inline' | 'hidden'
  cssCodeSplit: true,                   // Split CSS per async chunk
  assetsInlineLimit: 4096,              // Inline assets < 4KB as base64
}
```

---

## Plugin API

```ts
import type { Plugin } from 'vite';

function myPlugin(): Plugin {
  return {
    name: 'my-plugin',
    enforce: 'pre',  // 'pre' | 'post' — execution order

    // Build hooks (Rollup-compatible)
    resolveId(source, importer) {
      if (source === 'virtual:my-module') return '\0virtual:my-module';
    },

    load(id) {
      if (id === '\0virtual:my-module') {
        return 'export const data = "hello";';
      }
    },

    transform(code, id) {
      if (id.endsWith('.custom')) {
        return { code: transformedCode, map: null };
      }
    },

    // Vite-specific hooks
    configResolved(config) {
      // Access resolved config
    },

    configureServer(server) {
      // Add custom middleware to dev server
      server.middlewares.use('/api', handler);
    },

    handleHotUpdate({ file, server }) {
      // Custom HMR handling
      if (file.endsWith('.custom')) {
        server.ws.send({ type: 'full-reload' });
      }
    },
  };
}
```

---

## HMR API (Development)

```ts
// In application code
if (import.meta.hot) {
  import.meta.hot.accept();                         // Self-accepting module
  import.meta.hot.accept('./dep.ts', (newMod) => {}); // Accept dependency
  import.meta.hot.dispose((data) => {                // Cleanup on dispose
    data.savedState = currentState;
  });
  import.meta.hot.prune(() => {});                   // Module removed
  import.meta.hot.invalidate();                      // Force full reload
  import.meta.hot.data;                              // Persistent data across updates

  import.meta.hot.on('custom-event', (data) => {});  // Custom events
  import.meta.hot.send('custom-event', data);         // Send to server
}
```

React Fast Refresh is handled automatically by `@vitejs/plugin-react` — no manual HMR wiring needed for components.

---

## Vitest Configuration (within vite.config.mts)

```ts
test: {
  // Basics
  globals: true,                  // Inject describe/it/expect globally
  environment: 'jsdom',           // 'jsdom' | 'happy-dom' | 'node'
  include: ['src/**/*.{test,spec}.{ts,tsx}'],
  exclude: ['e2e/**'],

  // Setup
  setupFiles: ['./src/test-setup.ts'],

  // Coverage
  coverage: {
    provider: 'v8',               // 'v8' | 'istanbul'
    reporter: ['text', 'lcov'],
    reportsDirectory: './coverage',
    include: ['src/**/*.{ts,tsx}'],
    exclude: ['**/*.d.ts', '**/*.test.*'],
  },

  // Performance
  pool: 'forks',                  // 'forks' | 'threads' | 'vmForks'
  isolate: true,
  watch: false,
  passWithNoTests: true,

  // Reporters
  reporters: ['default', 'junit'],
}
```

---

## @nx/vite Integration

### NX Plugins (always include in plugins array)

```ts
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';

plugins: [
  react(),
  nxViteTsPaths(),           // Resolves TS path aliases from tsconfig.base.json
  nxCopyAssetsPlugin(['*.md']),
]
```

### NX Targets (project.json)

```json
{
  "targets": {
    "build": {
      "executor": "@nx/vite:build",
      "options": {
        "outputPath": "dist/apps/my-app"
      }
    },
    "serve": {
      "executor": "@nx/vite:dev-server",
      "options": {
        "buildTarget": "my-app:build"
      }
    },
    "test": {
      "executor": "@nx/vite:test",
      "options": {}
    }
  }
}
```

### Run Commands

```bash
pnpm nx serve my-app          # Dev server at http://localhost:4200
pnpm nx build my-app          # Production build
pnpm nx test my-app           # Run vitest
pnpm nx test my-app --watch   # Watch mode
```

---

## Environment Variables

```bash
# .env files (loaded automatically)
VITE_API_URL=https://api.example.com    # Exposed to client (VITE_ prefix)
DB_PASSWORD=secret                       # Server-only (no VITE_ prefix)
```

```ts
// Access in code
const apiUrl = import.meta.env.VITE_API_URL;
const mode = import.meta.env.MODE;           // 'development' | 'production'
const isDev = import.meta.env.DEV;           // boolean
const isProd = import.meta.env.PROD;         // boolean
```

---

## Key Differences: Vite 6 vs Earlier

| Feature | Vite 5 | Vite 6 |
|---------|--------|--------|
| Node.js | 18+ | 20.19+ / 22.12+ |
| Module resolution | Loose | Strict TS algorithm |
| `advancedChunks` | N/A | New regex-based chunking |
| Environment API | N/A | New multi-environment support |
| Dev server startup | Baseline | 15-30% faster (esbuild 0.19+) |
| HMR precision | Good | Better minimal-update detection |
| `__dirname` | Works | Use `import.meta.dirname` |
