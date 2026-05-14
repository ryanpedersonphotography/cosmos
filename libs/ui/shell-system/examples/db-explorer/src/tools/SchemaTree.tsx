import { useState } from 'react';
import './SchemaTree.css';
import { TABLES } from '../mock-db';

interface SchemaTreeParams {
  /** Optional table to start expanded. */
  highlight?: string;
}

export function SchemaTree({ params }: { params?: SchemaTreeParams }) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(params?.highlight ? [params.highlight] : []),
  );

  const toggle = (t: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  return (
    <ul className="schema-tree" aria-label="Schema">
      {TABLES.map((t) => {
        const open = expanded.has(t.name);
        return (
          <li key={t.name} className="schema-table">
            <button
              type="button"
              className="schema-table-header"
              data-active={t.name === params?.highlight ? 'true' : undefined}
              aria-expanded={open}
              onClick={() => {
                toggle(t.name);
              }}
            >
              <span className="schema-twirl">{open ? '▾' : '▸'}</span>
              <span className="schema-table-name">{t.name}</span>
              <span className="schema-table-count">{t.rowCount.toLocaleString()}</span>
            </button>
            {open && (
              <ul className="schema-columns">
                {t.columns.map((c) => (
                  <li key={c.name} className="schema-column">
                    <span className="schema-col-name">{c.name}</span>
                    <span className="schema-col-type">{c.type}</span>
                    {c.primary && (
                      <span className="schema-tag" data-tag="pk">
                        PK
                      </span>
                    )}
                    {c.fk && (
                      <span className="schema-tag" data-tag="fk">
                        FK→{c.fk.table}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
