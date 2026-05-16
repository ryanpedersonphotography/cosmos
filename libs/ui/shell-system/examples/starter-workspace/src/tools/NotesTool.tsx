import * as React from 'react';
import type { DockTool } from 'shell-system';
import './NotesTool.css';

export const NotesTool: DockTool<{ initialText?: string }> = ({ params }) => {
  const [text, setText] = React.useState(params?.initialText ?? '');
  return (
    <div className="starter-notes-tool">
      <textarea
        data-testid="notes-tool"
        className="starter-notes-tool-textarea"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
        }}
        placeholder="Type notes…"
      />
    </div>
  );
};
