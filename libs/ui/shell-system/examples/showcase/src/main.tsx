import * as React from 'react';
import { createRoot } from 'react-dom/client';
// `preset.css` covers foundation + components + default-dark theme +
// voyager style + dockview bridge in one import. The per-axis files below
// expand the runtime-switchable surface so the appearance switcher in the
// toolbar can flip every axis at runtime without round-trip page loads.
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
