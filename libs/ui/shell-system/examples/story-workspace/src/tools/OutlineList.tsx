import './OutlineList.css';

interface Beat {
  act: number;
  label: string;
  status: 'draft' | 'done' | 'todo';
}

interface OutlineListParams {
  beats?: Beat[];
}

const DEFAULT_BEATS: Beat[] = [
  { act: 1, label: 'Opening — establish Ada in the lab', status: 'done' },
  { act: 1, label: 'Inciting incident — the prototype wakes up', status: 'done' },
  { act: 2, label: 'Marlon arrives with the patent papers', status: 'draft' },
  { act: 2, label: 'Midpoint — Ada destroys her own notes', status: 'todo' },
  { act: 3, label: 'Climax — a choice between truth and the prize', status: 'todo' },
  { act: 3, label: 'Resolution — the journal entry', status: 'todo' },
];

/**
 * OutlineList — story-beat checklist. Configurations swap which act's
 * beats are shown (use case for ToolHost: render the same outline tool
 * inside different panel contexts with different filters).
 */
export function OutlineList({ params }: { params?: OutlineListParams }) {
  const beats = params?.beats ?? DEFAULT_BEATS;
  return (
    <ol className="outline-list">
      {beats.map((b) => (
        <li
          key={`${b.act}:${b.label}`}
          className="outline-row"
          data-status={b.status}
        >
          <span className="outline-act">Act {b.act}</span>
          <span className="outline-label">{b.label}</span>
          <span className="outline-status">{b.status}</span>
        </li>
      ))}
    </ol>
  );
}
