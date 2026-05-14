// ESLint flat config — regression gate, not a style enforcer.
// Goal: lint passes today + future regressions caught. Stay lenient.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  {
    // Ignore generated/vendor output and out-of-scope workspaces.
    // (ESLint does not lint .css files; no need to ignore tokens CSS explicitly.)
    ignores: [
      'dist/**',
      'node_modules/**',
      'examples/**',
      'coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    settings: {
      react: { version: '19' },
    },
    rules: {
      // react-hooks/recommended (flat config exposes rules individually)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      // React 19 / new JSX transform — no React import required.
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',

      // Lenient adjustments: this is a regression gate, not a refactor catalyst.
      // Allow underscore-prefixed unused args/vars (common pattern in event handlers / placeholders).
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],

      // Library code intentionally exposes some `any` at framework seams (slot, generic adapters).
      // Allow as warn so we still see new occurrences, but don't fail the gate.
      '@typescript-eslint/no-explicit-any': 'warn',

      // The codebase intentionally uses {} as "any non-nullish" in a few generic seams.
      // Disabling rather than mass-editing — the rule would require widespread Record<string, never> changes.
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },

  // Node-script files: relax browser-only assumptions.
  {
    files: ['scripts/**/*.{js,mjs,cjs}', '*.config.{js,mjs,cjs,ts}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
];
