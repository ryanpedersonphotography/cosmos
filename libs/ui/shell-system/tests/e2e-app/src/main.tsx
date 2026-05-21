import * as React from 'react';
import { createRoot } from 'react-dom/client';
// One preset import covers foundation + components + default-dark theme +
// voyager style + dockview bridge. Granular per-theme/per-style files are
// imported in App.tsx so the styles/themes route can switch axes at runtime.
import 'shell-system/preset.css';
import 'shell-system/themes/default-light.css';
import 'shell-system/themes/ocean-dark.css';
import 'shell-system/themes/ocean-light.css';
import 'shell-system/styles/nautilus.css';
import 'shell-system/styles/meadow.css';
import 'shell-system/styles/observatory.css';
import 'shell-system/styles/lantern.css';
import 'dockview-react/dist/styles/dockview.css';
import { App } from './App';
import './App.css';

const root = document.getElementById('root');
if (!root) throw new Error('No #root element');
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
