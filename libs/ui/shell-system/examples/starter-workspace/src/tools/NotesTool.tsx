import * as React from 'react';
import type { DockTool } from 'shell-system';

export const NotesTool: DockTool<{ initialText?: string }> = ({ params }) => {
  const [text, setText] = React.useState(params?.initialText ?? '');
  return (
    <div style={{ padding: '1rem', height: '100%', boxSizing: 'border-box' }}>
      <textarea
        data-testid="notes-tool"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
        }}
        placeholder="Type notes…"
        style={{ width: '100%', height: '100%', resize: 'none' }}
      />
    </div>
  );
};
