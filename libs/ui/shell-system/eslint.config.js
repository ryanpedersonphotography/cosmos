// ESLint flat config — 2026 React/TS stack.
//
// Layers (in order of application):
//   1. js.configs.recommended            — base JS hygiene
//   2. tseslint.strictTypeChecked        — strict + type-aware TS rules
//   3. tseslint.stylisticTypeChecked     — opinionated stylistic TS rules
//   4. react.configs.flat.recommended    — React 19 best practices
//   5. react.configs.flat['jsx-runtime'] — disables react-in-jsx-scope (React 19 JSX transform)
//   6. react-hooks                       — rules-of-hooks + exhaustive-deps
//   7. react-compiler                    — flags code that breaks React Compiler optimizations
//   8. Project-specific overrides
//
// Type-aware linting uses projectService (typescript-eslint v8+) so no manual
// `parserOptions.project` wiring is needed; the parser auto-discovers the
// nearest tsconfig.json per file.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactCompiler from 'eslint-plugin-react-compiler';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'examples/**/dist/**',
      'examples/**/node_modules/**',
      'examples/**/playwright-report/**',
      'examples/**/test-results/**',
      'coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'eslint.config.js',
      '*.config.{js,mjs,cjs,ts}',
      // Type-shim declaration files outside the tsconfig include (scripts/).
      // Pure type-only files; nothing to lint, and tseslint's projectService
      // can't resolve a project for them since scripts/ isn't in tsconfig.
      'scripts/**/*.d.{ts,mts,cts}',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-compiler': reactCompiler,
    },
    settings: {
      react: { version: '19' },
    },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,

      // PropTypes are redundant in TypeScript — types ARE the prop contract.
      'react/prop-types': 'off',
      // `React.Fragment` shorthand `<>` is fine; library code occasionally
      // uses explicit Fragment for keyed lists.
      'react/jsx-fragments': 'off',

      // react-hooks/recommended (flat config exposes rules individually)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',

      // React Compiler — flags code that prevents the compiler from
      // auto-memoizing (mutations during render, conditional hooks, etc.).
      'react-compiler/react-compiler': 'warn',

      // ── Intentional patterns at framework seams ──────────────────────────
      //
      // The library intentionally exposes `any` at type-erased adapter seams
      // (Slot, generic registries, dock-surface tool adapter). Replacing with
      // `unknown` would require widespread `as` assertions at every consumer
      // boundary -- which actually weakens type safety because the cast is
      // unchecked. Keep the `any` warning visible but tolerated.
      '@typescript-eslint/no-explicit-any': 'warn',

      // {} as "any non-nullish" appears in a few generic seams.
      '@typescript-eslint/no-empty-object-type': 'off',

      // Underscore-prefixed unused args/vars are an intentional convention
      // (event handler signatures, destructured placeholders).
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],

      // ── Strict-type-checked rules tuned for adapter-heavy library code ──
      //
      // The library's adapter seams cast `any` -> typed shapes. Strict-typed
      // rules flag every such crossing; downgrading to warn so the gate stays
      // green while still surfacing new occurrences.
      '@typescript-eslint/no-unsafe-assignment': 'warn',
      '@typescript-eslint/no-unsafe-member-access': 'warn',
      '@typescript-eslint/no-unsafe-call': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      '@typescript-eslint/no-unsafe-return': 'warn',
      // `unbound-method` fires constantly when libraries pass methods as
      // callbacks (e.g. `setState`, hook callbacks). Off across the board.
      '@typescript-eslint/unbound-method': 'off',

      // CSS grid-template / layout strings interpolate numeric px values --
      // `${size}px` is the natural pattern. Allow numbers in template strings.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],

      // Defensive nullable checks are intentional in adapter code where the
      // upstream type system says "non-null" but runtime can still produce
      // undefined (e.g. third-party library boundaries). Warn so new ones are
      // visible without failing the gate.
      '@typescript-eslint/no-unnecessary-condition': 'warn',
    },
  },

  // Test files: relax a few patterns that are intentional in test code.
  {
    files: ['tests/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: {
      // `!` is common in tests after `expect(...).toBeDefined()` guards.
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Mocks routinely use `any`.
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      // Tests routinely use template strings with non-string interpolation.
      '@typescript-eslint/restrict-template-expressions': 'off',
      // Test imperatives often use empty arrow functions.
      '@typescript-eslint/no-empty-function': 'off',
    },
  },

  // Example / harness e2e + playwright configs: per-workspace tsconfigs only
  // include `src` + `vite.config.ts`, so type-aware rules can't resolve
  // project info for these files. Disable type-checking but keep stylistic
  // + correctness.
  {
    files: [
      'examples/*/e2e/**/*.{ts,tsx}',
      'examples/*/playwright.config.ts',
      'tests/e2e-app/e2e/**/*.{ts,tsx}',
      'tests/e2e-app/playwright.config.ts',
    ],
    extends: [tseslint.configs.disableTypeChecked],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  // Example src code: demo/teaching code that idiomatically uses
  // non-null-assertions for known-stable DOM references and mock data
  // generators. Same relaxation the library's own test files get.
  {
    files: ['examples/*/src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  // Harness src code: same relaxations as examples/*/src — the harness
  // workspace's tsconfig is its own; type-aware rules can resolve via
  // projectService against tests/e2e-app/tsconfig.json.
  {
    files: ['tests/e2e-app/src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  // Plain JS files (Node scripts) — no type-aware rules.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
);
