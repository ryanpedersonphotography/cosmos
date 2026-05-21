import * as React from 'react';
import type { DockTool } from 'shell-system';

export interface NotesParams {
  initialText?: string;
}

export const NotesTool: DockTool<NotesParams> = ({ params }) => {
  const [text, setText] = React.useState(params?.initialText ?? '');
  return (
    <div className="showcase-tool showcase-notes-tool">
      <textarea
        value={text}
        placeholder="Type notes…"
        onChange={(e) => {
          setText(e.target.value);
        }}
      />
    </div>
  );
};
