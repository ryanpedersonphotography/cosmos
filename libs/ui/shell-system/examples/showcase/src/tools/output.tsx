import type { DockTool } from 'shell-system';

export interface OutputParams {
  messages?: readonly string[];
}

export const OutputTool: DockTool<OutputParams> = ({ params }) => {
  const messages = params?.messages ?? [];
  return (
    <div className="showcase-tool">
      <h3 style={{ marginTop: 0 }}>Output</h3>
      {messages.length === 0 ? (
        <p style={{ opacity: 0.7, margin: 0 }}>
          No output yet. A real consumer would stream log lines / build output / query results into{' '}
          <code>params.messages</code>.
        </p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
          {messages.map((m, i) => (
            // eslint-disable-next-line react/no-array-index-key -- placeholder content, no stable ids
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
