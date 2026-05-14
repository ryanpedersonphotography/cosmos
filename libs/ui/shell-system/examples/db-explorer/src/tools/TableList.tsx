import './TableList.css';
import { TABLES } from '../mock-db';

interface TableListParams {
  activeTable?: string;
  onSelect?: (table: string) => void;
}

export function TableList({ params }: { params?: TableListParams }) {
  return (
    <ul className="tbl-list" aria-label="Tables">
      {TABLES.map((t) => (
        <li key={t.name}>
          <button
            type="button"
            className="tbl-row"
            data-active={t.name === params?.activeTable ? 'true' : undefined}
            onClick={() => params?.onSelect?.(t.name)}
          >
            <span className="tbl-name">{t.name}</span>
            <span className="tbl-count">{t.rowCount.toLocaleString()}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
