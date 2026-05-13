import { useEffect, useState } from 'react';
import './QueryEditor.css';
import { runQuery, type Row } from '../mock-db';

interface QueryEditorParams {
  query?: string;
  autoRun?: boolean;
  onResult?: (result: { columns: string[]; rows: Row[]; sql: string }) => void;
}

const SAMPLES: Record<string, string> = {
  default: 'SELECT * FROM users;',
  joined:
    'SELECT users.email, orders.total_cents\nFROM orders\nJOIN users ON users.id = orders.user_id\nLIMIT 8;',
  aggregate:
    'SELECT status, COUNT(*) AS n\nFROM orders\nGROUP BY status;',
};

export function QueryEditor({ params }: { params?: QueryEditorParams }) {
  const initial = params?.query ?? SAMPLES.default ?? '';
  const [sql, setSql] = useState(initial);

  useEffect(() => {
    if (params?.query !== undefined) setSql(params.query);
  }, [params?.query]);

  const run = () => params?.onResult?.({ ...runQuery(sql), sql });

  useEffect(() => {
    if (params?.autoRun) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="qry-editor">
      <header className="qry-editor-header">
        <span>SQL</span>
        <button type="button" className="qry-run" onClick={run}>▶ Run</button>
      </header>
      <textarea
        className="qry-editor-input"
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        spellCheck={false}
        aria-label="SQL query"
      />
    </div>
  );
}
