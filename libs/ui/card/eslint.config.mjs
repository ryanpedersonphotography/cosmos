import baseConfig from '../../../eslint.config.js';

export default [
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {},
  },
  {
    files: ['**/*.stories.ts', '**/*.stories.tsx'],
    rules: {
      '@nx/enforce-module-boundaries': 'off',
    },
  },
];
