import baseConfig from '../../eslint.config.js';

export default [
  ...baseConfig,
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    // Override or add rules here
    rules: {},
  },
  {
    ignores: ['storybook-static/**'],
  },
];
