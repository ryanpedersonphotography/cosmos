import { useMemo } from 'react';
import './MindMap.css';

interface MindMapParams {
  layout?: 'radial' | 'tree';
  attachment?: { kind: string; id: string };
}

interface MindNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

interface MindEdge {
  from: string;
  to: string;
}

const NODES: MindNode[] = [
  { id: 'core', label: 'Theme', x: 250, y: 180 },
  { id: 'ada',  label: 'Ada',   x: 90,  y: 80 },
  { id: 'mar',  label: 'Marlon', x: 410, y: 80 },
  { id: 'nia',  label: 'Nia',   x: 250, y: 60 },
  { id: 'lab',  label: 'Lab',   x: 90,  y: 280 },
  { id: 'docs', label: 'Notes', x: 410, y: 280 },
  { id: 'end',  label: 'Choice', x: 250, y: 320 },
];

const EDGES: MindEdge[] = [
  { from: 'core', to: 'ada' },
  { from: 'core', to: 'mar' },
  { from: 'core', to: 'nia' },
  { from: 'core', to: 'lab' },
  { from: 'core', to: 'docs' },
  { from: 'core', to: 'end' },
  { from: 'ada',  to: 'lab' },
  { from: 'mar',  to: 'docs' },
];

/**
 * MindMap — a stand-in for a real mindmap editor. Renders a deterministic
 * SVG arrangement attached to the current story. Zero shell-system
 * imports — params is the only contract.
 */
export function MindMap({ params }: { params?: MindMapParams }) {
  const layout = params?.layout ?? 'radial';
  const attachment = params?.attachment;
  const nodeIndex = useMemo(() => {
    const map = new Map<string, MindNode>();
    NODES.forEach((n) => map.set(n.id, n));
    return map;
  }, []);

  return (
    <div className="mindmap" data-layout={layout}>
      <header className="mindmap-header">
        <span className="mindmap-title">Mind Map</span>
        <span className="mindmap-meta">layout: {layout}</span>
        {attachment && (
          <span className="mindmap-attachment">
            ⛓ attached to {attachment.kind}: <strong>{attachment.id}</strong>
          </span>
        )}
      </header>
      <svg viewBox="0 0 500 400" className="mindmap-canvas" role="img" aria-label={`Mind map (${layout})`}>
        {EDGES.map((e, i) => {
          const a = nodeIndex.get(e.from);
          const b = nodeIndex.get(e.to);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className="mindmap-edge"
            />
          );
        })}
        {NODES.map((n) => (
          <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
            <circle r={n.id === 'core' ? 22 : 16} className="mindmap-node" data-core={n.id === 'core'} />
            <text className="mindmap-label">{n.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
