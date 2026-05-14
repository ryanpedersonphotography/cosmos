import { useState } from 'react';
import './FileTree.css';

interface Node {
  name: string;
  type: 'folder' | 'file';
  children?: Node[];
}

const TREE: Node[] = [
  {
    name: 'src',
    type: 'folder',
    children: [
      {
        name: 'shell',
        type: 'folder',
        children: [
          { name: 'shell.tsx', type: 'file' },
          { name: 'shell.css', type: 'file' },
          { name: 'index.ts', type: 'file' },
        ],
      },
      {
        name: 'panel',
        type: 'folder',
        children: [
          { name: 'panel.tsx', type: 'file' },
          { name: 'panel-action.tsx', type: 'file' },
          { name: 'panel.css', type: 'file' },
        ],
      },
      {
        name: 'splitter',
        type: 'folder',
        children: [
          { name: 'splitter.tsx', type: 'file' },
          { name: 'use-splitter.ts', type: 'file' },
        ],
      },
      { name: 'index.ts', type: 'file' },
    ],
  },
  {
    name: 'tests',
    type: 'folder',
    children: [
      { name: 'shell.test.tsx', type: 'file' },
      { name: 'panel.test.tsx', type: 'file' },
    ],
  },
  { name: 'package.json', type: 'file' },
  { name: 'tsconfig.json', type: 'file' },
  { name: 'README.md', type: 'file' },
];

function Row({
  node,
  depth,
  expanded,
  onToggle,
  path,
  selected,
  onSelect,
}: {
  node: Node;
  depth: number;
  expanded: Set<string>;
  onToggle: (path: string) => void;
  path: string;
  selected: string | null;
  onSelect: (path: string) => void;
}) {
  const isOpen = expanded.has(path);
  const isFolder = node.type === 'folder';
  const isSelected = selected === path;
  return (
    <>
      <button
        type="button"
        className="ft-row"
        data-selected={isSelected ? 'true' : undefined}
        onClick={() => {
          if (isFolder) onToggle(path);
          else onSelect(path);
        }}
        style={{ paddingLeft: 6 + depth * 12 }}
      >
        <span className="ft-chev" aria-hidden="true">
          {isFolder ? (isOpen ? '▾' : '▸') : ''}
        </span>
        <span className="ft-icon" aria-hidden="true">
          {isFolder ? (isOpen ? '📂' : '📁') : '📄'}
        </span>
        <span className="ft-name">{node.name}</span>
      </button>
      {isFolder && isOpen && node.children
        ? node.children.map((c) => (
            <Row
              key={`${path}/${c.name}`}
              node={c}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
              path={`${path}/${c.name}`}
              selected={selected}
              onSelect={onSelect}
            />
          ))
        : null}
    </>
  );
}

export function FileTree() {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['src', 'src/shell']));
  const [selected, setSelected] = useState<string | null>('src/shell/shell.tsx');

  const onToggle = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  return (
    <div className="ft">
      {TREE.map((n) => (
        <Row
          key={n.name}
          node={n}
          depth={0}
          expanded={expanded}
          onToggle={onToggle}
          path={n.name}
          selected={selected}
          onSelect={setSelected}
        />
      ))}
    </div>
  );
}
