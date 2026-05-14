import './ResultsGrid.css';
import type { Row } from '../mock-db';

interface ResultsGridParams {
  columns?: string[];
  rows?: Row[];
  sql?: string;
}

export function ResultsGrid({ params }: { params?: ResultsGridParams }) {
  const columns = params?.columns ?? [];
  const rows = params?.rows ?? [];
  const sql = params?.sql;

  if (rows.length === 0) {
    return (
      <div className="results-empty">
        <p>Run a query to see results.</p>
        {sql && <pre className="results-empty-sql">{sql}</pre>}
      </div>
    );
  }

  return (
    <div className="results-grid">
      <header className="results-header">
        <span>{rows.length} row(s)</span>
        {sql && (
          <span className="results-sql" title={sql}>
            {sql.slice(0, 60)}
            {sql.length > 60 ? '…' : ''}
          </span>
        )}
      </header>
      <div className="results-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              // Use the first non-null column value as a stable row key
              // when present; fall back to index for query results that
              // don't project a primary key.
              const firstCol = columns[0];
              const v = firstCol ? row[firstCol] : null;
              const rowKey =
                v !== null && v !== undefined ? `${firstCol}:${String(v)}:${i}` : `idx:${i}`;
              return (
                <tr key={rowKey}>
                  {columns.map((c) => (
                    <td key={c}>
                      {row[c] === null ? (
                        <span className="results-null">NULL</span>
                      ) : (
                        String(row[c])
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
