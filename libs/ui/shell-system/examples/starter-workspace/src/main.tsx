import * as React from 'react';
import { createRoot } from 'react-dom/client';
// Lesson 1 — where CSS imports go. Two imports cover the canonical
// default surface: shell-system bundles foundation + components + default
// theme + Voyager style + DockView bridge into one preset; DockView's
// structural CSS stays a separate consumer-side import (third-party).
import 'shell-system/preset.css';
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
