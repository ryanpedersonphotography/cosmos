import './Welcome.css';

const QUICK_ACTIONS: Array<{ label: string; hint: string }> = [
  { label: 'New File', hint: '⌘N' },
  { label: 'Open Folder…', hint: '⌘O' },
  { label: 'Clone Repository…', hint: '' },
  { label: 'Connect to Server…', hint: '' },
];

const RECENT: Array<{ name: string; path: string }> = [
  { name: 'shell-system', path: '~/Cosmos/shell-system' },
  { name: 'cosmos-creator-v3', path: '~/Cosmos/cosmos-creator-v3' },
  { name: 'ui-shell', path: '~/Cosmos/ui-shell' },
];

export function Welcome() {
  return (
    <div className="wel">
      <header className="wel-header">
        <h1 className="wel-title">shell-system</h1>
        <p className="wel-sub">
          Composable React primitives for building IDE-style application shells.
        </p>
      </header>

      <section className="wel-grid">
        <div className="wel-card">
          <h2 className="wel-card-title">Start</h2>
          <ul className="wel-list">
            {QUICK_ACTIONS.map((a) => (
              <li key={a.label} className="wel-row">
                <button type="button" className="wel-link">
                  {a.label}
                </button>
                {a.hint ? <span className="wel-hint">{a.hint}</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="wel-card">
          <h2 className="wel-card-title">Recent</h2>
          <ul className="wel-list">
            {RECENT.map((r) => (
              <li key={r.path} className="wel-row">
                <button type="button" className="wel-link">
                  {r.name}
                </button>
                <span className="wel-hint">{r.path}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="wel-foot">
        <span className="wel-foot-item">
          Six primitives · Shell · Panel · Toolbar · Splitter · SplitSurface · DockSurface
        </span>
      </footer>
    </div>
  );
}
