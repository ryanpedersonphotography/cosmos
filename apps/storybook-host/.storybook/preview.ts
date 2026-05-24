import type { Preview } from '@storybook/react-vite';
import React from 'react';
import { initialize, mswLoader } from 'msw-storybook-addon';
import { CosmosStoryProvider } from './CosmosStoryProvider';

import '../../../libs/ui/shell-system/src/preset.css';
import 'dockview-react/dist/styles/dockview.css';

initialize({
  onUnhandledRequest: ({ url, method }) => {
    const pathname = new URL(url).pathname;
    if (pathname.startsWith('/api') || pathname.startsWith('/rpc')) {
      throw new Error(
        `Unhandled ${method} request to ${url}. Add an MSW handler.`
      );
    }
  },
});

const preview: Preview = {
  tags: ['autodocs'],
  loaders: [mswLoader],

  globalTypes: {
    appContext: {
      description: 'App shell/context consuming the primitives',
      toolbar: {
        title: 'App',
        icon: 'browser',
        items: [
          { value: 'platform', title: 'Platform' },
          { value: 'editor', title: 'Editor' },
          { value: 'reader', title: 'Reader' },
          { value: 'admin', title: 'Admin' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: 'Token theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'default', title: 'Default' },
          { value: 'ocean', title: 'Ocean' },
        ],
        dynamicTitle: true,
      },
    },
    mode: {
      description: 'Color mode',
      toolbar: {
        title: 'Mode',
        icon: 'circlehollow',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
    style: {
      description: 'Shell style (density/sharpness axis)',
      toolbar: {
        title: 'Style',
        icon: 'switchalt',
        items: [
          { value: 'voyager', title: 'Voyager' },
          { value: 'nautilus', title: 'Nautilus' },
          { value: 'meadow', title: 'Meadow' },
          { value: 'lantern', title: 'Lantern' },
          { value: 'observatory', title: 'Observatory' },
        ],
        dynamicTitle: true,
      },
    },
  },

  initialGlobals: {
    appContext: 'platform',
    theme: 'default',
    mode: 'dark',
    style: 'voyager',
  },

  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: { disable: true },
    docs: {
      toc: true,
      codePanel: true,
    },
  },

  decorators: [
    (Story, context) => {
      const { appContext, theme, mode, style } = context.globals;
      return React.createElement(
        CosmosStoryProvider,
        { appContext, theme, mode, style },
        React.createElement(Story),
      );
    },
  ],
};

export default preview;
