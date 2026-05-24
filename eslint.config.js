/**
 * Cosmos NX monorepo — ESLint flat config (2026 style)
 *
 * Pre-staged by the cosmos execution plan. The orchestrate-cosmos harness copies this
 * to /Users/ryanpederson/Cosmos/cosmos/eslint.config.js during Phase 1.3.
 *
 * This is the STRUCTURAL ENFORCEMENT of the module-boundary rules documented in
 * AGENTS.md. The two MUST stay in sync; this file is authoritative.
 *
 * Flat-config notes:
 * - ESLint 9+ uses flat config (eslint.config.js) instead of .eslintrc.*
 * - Plugins are imported and referenced by object, not by string
 * - Config is an array; later entries override earlier
 * - Each config can scope via `files` glob; omit `files` to apply universally
 */

import nx from '@nx/eslint-plugin';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';

export default [
  // ─── 1. Ignore patterns ──────────────────────────────────────────────
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.nx/**',
      '**/coverage/**',
      '**/.obsidian-vault/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'libs/ui/shell-system/src/tokens/**',
      '**/vite.config.*.timestamp*',
      '**/vitest.config.*.timestamp*',
    ],
  },

  // ─── 2. Base TypeScript config (applies to all .ts/.tsx) ─────────────
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,

      // React 19: JSX runtime is automatic; no need to import React
      'react/react-in-jsx-scope': 'off',
      // Using TypeScript for prop types
      'react/prop-types': 'off',
      // Allow unused vars prefixed with _
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // ─── 3. Module boundary enforcement (THE load-bearing rule) ──────────
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            // Apps can compose feature/tool/ui/util libs — never reach into domain or data-access directly.
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:feature',
                'type:tool',
                'type:ui',
                'type:util',
              ],
            },
            // Features can compose tools + data-access + domain + ui + util — never reach into other features.
            {
              sourceTag: 'type:feature',
              onlyDependOnLibsWithTags: [
                'type:tool',
                'type:ui',
                'type:data-access',
                'type:domain',
                'type:util',
              ],
            },
            // Tools can use UI, domain, util, and data-access SCHEMA — never another tool, never a feature, never an adapter implementation directly.
            {
              sourceTag: 'type:tool',
              onlyDependOnLibsWithTags: [
                'type:ui',
                'type:domain',
                'type:util',
                'type:data-access',
              ],
            },
            // UI primitives are leaves except for utils — strictly no business logic dependencies.
            {
              sourceTag: 'type:ui',
              onlyDependOnLibsWithTags: ['type:ui', 'type:util'],
            },
            // Data-access composes other data-access + domain + util — never reaches into UI.
            {
              sourceTag: 'type:data-access',
              onlyDependOnLibsWithTags: [
                'type:data-access',
                'type:domain',
                'type:util',
              ],
            },
            // Domain is pure logic — only depends on more domain or utils.
            {
              sourceTag: 'type:domain',
              onlyDependOnLibsWithTags: ['type:domain', 'type:util'],
            },
            // Utils are leaves.
            {
              sourceTag: 'type:util',
              onlyDependOnLibsWithTags: ['type:util'],
            },
          ],
        },
      ],
    },
  },

  // ─── 3b. Storybook config files: exempt from module boundaries ──────
  // .storybook/ files are Storybook infrastructure that legitimately
  // imports CSS and components across project boundaries.
  {
    files: ['**/.storybook/**/*.{ts,tsx,js,jsx}'],
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': 'off',
    },
  },

  // ─── 4. Tool libs: extra rules ───────────────────────────────────────
  {
    files: ['libs/tool/**/*.{ts,tsx}'],
    rules: {
      // Tool libs MUST NOT cross-import each other; the boundary rule catches this,
      // but adding a redundant check via no-restricted-imports makes the violation
      // explicit at the import line (not just at lint summary time).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@cosmos/tool-*'],
              message:
                'Tool libs MUST NOT import other tool libs. If coordination is needed, lift to a type:feature lib (deferred to future phases). See AGENTS.md.',
            },
          ],
        },
      ],
    },
  },

  // ─── 5. App code: extra rules ────────────────────────────────────────
  {
    files: ['apps/**/*.{ts,tsx}'],
    rules: {
      // Apps must not contain business logic; this rule fires on common offenders.
      // Manually maintained — extend as patterns emerge.
      'no-restricted-syntax': [
        'warn',
        {
          selector: 'TSInterfaceDeclaration[id.name=/.*Schema$/]',
          message:
            'Schema interfaces belong in libs/data-access/schema (deferred to future phases). Not in apps/.',
        },
      ],
    },
  },
];
