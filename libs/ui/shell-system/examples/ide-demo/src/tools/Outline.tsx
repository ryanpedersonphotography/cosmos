import './Outline.css';

interface Item {
  name: string;
  kind: 'function' | 'const' | 'type' | 'class';
  depth: number;
}

const OUTLINE: Item[] = [
  { name: "import 'shell-system/foundation.css'", kind: 'const', depth: 0 },
  { name: 'dockTools', kind: 'const', depth: 0 },
  { name: 'initialDockLayout', kind: 'const', depth: 0 },
  { name: 'App', kind: 'function', depth: 0 },
  { name: 'Shell', kind: 'class', depth: 1 },
  { name: 'Shell.Top', kind: 'class', depth: 2 },
  { name: 'Toolbar', kind: 'class', depth: 3 },
  { name: 'Shell.Left', kind: 'class', depth: 2 },
  { name: 'Panel', kind: 'class', depth: 3 },
  { name: 'FileTree', kind: 'function', depth: 4 },
  { name: 'Shell.Center', kind: 'class', depth: 2 },
  { name: 'DockSurface', kind: 'class', depth: 3 },
  { name: 'Shell.Right', kind: 'class', depth: 2 },
  { name: 'SplitSurface', kind: 'class', depth: 3 },
  { name: 'Inspector', kind: 'function', depth: 4 },
  { name: 'Outline', kind: 'function', depth: 4 },
];

const SIGIL: Record<Item['kind'], string> = {
  function: 'ƒ',
  const: '◇',
  type: 'τ',
  class: '⌗',
};

export function Outline() {
  return (
    <div className="ol">
      {OUTLINE.map((item, i) => (
        <div
          key={i}
          className="ol-row"
          style={{ paddingLeft: 8 + item.depth * 12 }}
          data-kind={item.kind}
        >
          <span className="ol-sigil" aria-hidden="true">
            {SIGIL[item.kind]}
          </span>
          <span className="ol-name">{item.name}</span>
        </div>
      ))}
    </div>
  );
}
