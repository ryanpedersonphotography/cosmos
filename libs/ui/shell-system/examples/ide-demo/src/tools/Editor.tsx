import './Editor.css';

import type { DockTool } from 'shell-system';

interface EditorParams {
  filename?: string;
}

const SAMPLES: Record<string, string> = {
  'main.tsx': `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('No #root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
  'App.tsx': `import 'shell-system/tokens.css';
import 'shell-system/styles.css';
import 'shell-system/dockview-theme.css';

import {
  Shell, Panel, Toolbar, SplitSurface, DockSurface,
} from 'shell-system';

export function App() {
  return (
    <Shell defaultSizes={{ top: 32, left: 240, right: 280, bottom: 200, footer: 22 }}>
      <Shell.Top><Toolbar>{/* ... */}</Toolbar></Shell.Top>
      <Shell.Left><Panel>{/* FileTree */}</Panel></Shell.Left>
      <Shell.Center><DockSurface tools={dockTools} /></Shell.Center>
      <Shell.Right><SplitSurface orientation="vertical">{/* ... */}</SplitSurface></Shell.Right>
      <Shell.Bottom><Panel>{/* Console */}</Panel></Shell.Bottom>
      <Shell.Footer>{/* StatusBar */}</Shell.Footer>
    </Shell>
  );
}
`,
};

export const Editor: DockTool<EditorParams> = ({ params }) => {
  const filename = params?.filename ?? 'main.tsx';
  const source = SAMPLES[filename] ?? `// ${filename}\n\n(no preview)\n`;
  const lines = source.split('\n');
  return (
    <div className="ed">
      <div className="ed-gutter" aria-hidden="true">
        {lines.map((_, i) => (
          <span key={i} className="ed-lineno">
            {i + 1}
          </span>
        ))}
      </div>
      <pre className="ed-code" aria-label={`Source of ${filename}`}>
        {source}
      </pre>
    </div>
  );
};
