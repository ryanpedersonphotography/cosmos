import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/ui/shell-system/src/**/*.mdx',
    '../../../libs/ui/shell-system/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/ui/tree-view/src/**/*.mdx',
    '../../../libs/ui/tree-view/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/ui/card/src/**/*.mdx',
    '../../../libs/ui/card/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/ui/kanban-board/src/**/*.mdx',
    '../../../libs/ui/kanban-board/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/ui/drop-slot/src/**/*.mdx',
    '../../../libs/ui/drop-slot/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/node-map/src/**/*.mdx',
    '../../../libs/tool/node-map/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/beat-board/src/**/*.mdx',
    '../../../libs/tool/beat-board/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/command-console/src/**/*.mdx',
    '../../../libs/tool/command-console/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/prose-editor/src/**/*.mdx',
    '../../../libs/tool/prose-editor/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/markdown-preview/src/**/*.mdx',
    '../../../libs/tool/markdown-preview/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',

    '../../../libs/tool/notes-scratchpad/src/**/*.mdx',
    '../../../libs/tool/notes-scratchpad/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
  ],

  staticDirs: ['../public'],

  addons: [
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
    {
      name: getAbsolutePath('@storybook/addon-mcp'),
      options: {
        toolsets: { dev: true, docs: true, test: true },
      },
    },
    getAbsolutePath('@chromatic-com/storybook'),
    getAbsolutePath('storybook-addon-pseudo-states'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {
      builder: { viteConfigPath: 'vite.config.mts' },
    },
  },

  typescript: {
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      propFilter: (prop) =>
        prop.parent ? !/node_modules/.test(prop.parent.fileName) : true,
    },
  },

  docs: {
    defaultName: 'Docs',
  },

  tags: {
    legacy: { defaultFilterSelection: 'exclude' },
    experimental: { defaultFilterSelection: 'exclude' },
    deprecated: { defaultFilterSelection: 'exclude' },
    'ai-generated': { defaultFilterSelection: 'exclude' },
    'manual-only': { defaultFilterSelection: 'exclude' },
    'visual-only': { defaultFilterSelection: 'exclude' },
  },
};

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default config;
