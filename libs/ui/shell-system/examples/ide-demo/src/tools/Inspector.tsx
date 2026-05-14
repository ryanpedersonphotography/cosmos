import './Inspector.css';

interface Row {
  key: string;
  value: string;
}
interface Section {
  title: string;
  rows: Row[];
}

const SECTIONS: Section[] = [
  {
    title: 'Element',
    rows: [
      { key: 'tag', value: 'div' },
      { key: 'class', value: 'shell-panel' },
      { key: 'id', value: '—' },
    ],
  },
  {
    title: 'Layout',
    rows: [
      { key: 'width', value: '240px' },
      { key: 'height', value: '100%' },
      { key: 'display', value: 'flex' },
      { key: 'flex-direction', value: 'column' },
      { key: 'overflow', value: 'hidden' },
    ],
  },
  {
    title: 'Typography',
    rows: [
      { key: 'font-family', value: 'ui-sans-serif, …' },
      { key: 'font-size', value: '12.5px' },
      { key: 'line-height', value: '1.4' },
      { key: 'color', value: 'var(--shell-fg)' },
    ],
  },
  {
    title: 'Box',
    rows: [
      { key: 'padding', value: '0' },
      { key: 'margin', value: '0' },
      { key: 'border', value: '1px solid var(--shell-border)' },
    ],
  },
];

export function Inspector() {
  return (
    <div className="insp">
      {SECTIONS.map((section) => (
        <section key={section.title} className="insp-section">
          <h3 className="insp-section-head">{section.title}</h3>
          <dl className="insp-table">
            {section.rows.map((row) => (
              <div key={row.key} className="insp-row">
                <dt className="insp-key">{row.key}</dt>
                <dd className="insp-value">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
