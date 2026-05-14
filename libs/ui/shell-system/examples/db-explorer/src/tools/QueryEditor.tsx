import { useEffect, useRef, useState } from 'react';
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
  aggregate: 'SELECT status, COUNT(*) AS n\nFROM orders\nGROUP BY status;',
};

export function QueryEditor({ params }: { params?: QueryEditorParams }) {
  const initial = params?.query ?? SAMPLES.default ?? '';
  const [sql, setSql] = useState(initial);

  // Capture mount-time values in a ref so the auto-run effect can fire
  // exactly once without lying to the linter via eslint-disable. The
  // `params` reference can change on every parent render — but the
  // user-intent at mount is "run once if autoRun was true at mount".
  const mountInfo = useRef({
    autoRun: params?.autoRun ?? false,
    query: initial,
    onResult: params?.onResult,
  });

  useEffect(() => {
    if (params?.query !== undefined) setSql(params.query);
  }, [params?.query]);

  const run = () => params?.onResult?.({ ...runQuery(sql), sql });

  useEffect(() => {
    const { autoRun, query, onResult } = mountInfo.current;
    if (autoRun && onResult) {
      onResult({ ...runQuery(query), sql: query });
    }
  }, []);

  return (
    <div className="qry-editor">
      <header className="qry-editor-header">
        <span>SQL</span>
        <button type="button" className="qry-run" onClick={run}>
          ▶ Run
        </button>
      </header>
      <textarea
        className="qry-editor-input"
        value={sql}
        onChange={(e) => {
          setSql(e.target.value);
        }}
        spellCheck={false}
        aria-label="SQL query"
      />
    </div>
  );
}
