import { useMemo } from 'react';
import './TableViewer.css';
import { getRows, TABLES, type ColumnDef } from '../mock-db';

interface TableViewerParams {
  tableName?: string;
  /** Optional rows limit; defaults to 12. */
  limit?: number;
}

export function TableViewer({ params }: { params?: TableViewerParams }) {
  const tableName = params?.tableName ?? 'users';
  const limit = params?.limit ?? 12;

  const table = useMemo(() => TABLES.find((t) => t.name === tableName), [tableName]);
  const rows = useMemo(() => getRows(tableName, limit), [tableName, limit]);

  if (!table) {
    return <div className="tbl-empty">No table named &lsquo;{tableName}&rsquo;.</div>;
  }

  return (
    <div className="tbl-view">
      <header className="tbl-view-header">
        <span className="tbl-view-name">{table.name}</span>
        <span className="tbl-view-meta">
          {rows.length} of {table.rowCount.toLocaleString()} rows
        </span>
      </header>
      <div className="tbl-view-scroll">
        <table>
          <thead>
            <tr>
              {table.columns.map((c) => (
                <th key={c.name}>
                  <span>{c.name}</span>
                  <span className="tbl-view-coltype">{c.type}</span>
                  {c.primary && (
                    <span className="tbl-view-tag" data-tag="pk">
                      PK
                    </span>
                  )}
                  {c.fk && (
                    <span className="tbl-view-tag" data-tag="fk">
                      FK
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              // Prefer the primary-key column's value as a stable row key
              // so React reconciliation survives row insertion / sorting.
              // Fall back to index when no PK exists in the projection.
              const pkCol = table.columns.find((c) => c.primary);
              const rowKey =
                pkCol && row[pkCol.name] != null
                  ? `${pkCol.name}:${String(row[pkCol.name])}`
                  : `idx:${i}`;
              return (
                <tr key={rowKey}>
                  {table.columns.map((c: ColumnDef) => (
                    <td key={c.name}>
                      {row[c.name] === null ? (
                        <span className="tbl-view-null">NULL</span>
                      ) : (
                        String(row[c.name])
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
