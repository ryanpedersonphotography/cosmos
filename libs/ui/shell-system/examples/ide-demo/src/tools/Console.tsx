import { useState } from 'react';
import './Console.css';

type LogKind = 'log' | 'info' | 'warn' | 'error';
interface Line {
  kind: LogKind;
  text: string;
}

const INITIAL: Line[] = [
  { kind: 'log', text: '$ pnpm dev' },
  { kind: 'info', text: '  vite v6 ready in 234 ms' },
  { kind: 'info', text: '  ➜ http://localhost:5183/' },
  { kind: 'log', text: '$ pnpm build' },
  { kind: 'info', text: '  tsup v8.5.1 — building shell-system' },
  { kind: 'info', text: '  ESM 17.00 KB · CJS 19.06 KB · .d.ts 20.13 KB' },
  { kind: 'warn', text: '  warn: experimental peer dep on react 19' },
  { kind: 'log', text: '$ pnpm test' },
  { kind: 'info', text: '  101 tests / 9 files green in 962 ms' },
];

export function Console() {
  const [lines, setLines] = useState<Line[]>(INITIAL);
  const [draft, setDraft] = useState('');

  const submit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setLines((prev) => [
      ...prev,
      { kind: 'log', text: `$ ${text}` },
      { kind: 'info', text: `  (mock: '${text}' produced no output)` },
    ]);
    setDraft('');
  };

  return (
    <div className="cn">
      <div className="cn-body" role="log" aria-live="polite">
        {lines.map((line, i) => (
          <div key={i} className="cn-line" data-kind={line.kind}>
            {line.text}
          </div>
        ))}
      </div>
      <form className="cn-prompt" onSubmit={submit}>
        <span className="cn-prompt-glyph" aria-hidden="true">
          $
        </span>
        <input
          className="cn-input"
          type="text"
          name="console-input"
          placeholder="Type a command (mock)"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
          }}
          aria-label="Console input"
        />
      </form>
    </div>
  );
}
