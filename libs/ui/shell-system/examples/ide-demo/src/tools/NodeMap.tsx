import { useMemo } from 'react';
import './NodeMap.css';

interface NodeMapParams {
  /** Visual layout algorithm hint. */
  layout?: 'tree' | 'force' | 'grid';
  /** Optional attachment — e.g. a story id when used from brainstorm mode. */
  attachment?: { kind: string; id: string };
  /** Optional seed for the deterministic node placement. */
  seed?: number;
}

/**
 * NodeMap — a stand-in for a real node-map / mind-map editor. Renders a
 * deterministic SVG arrangement so the demo can show different "modes" of
 * the same tool by varying `params.layout` and `params.attachment`.
 *
 * The tool has ZERO shell-system imports — it speaks only through `params`.
 */
export function NodeMap({ params }: { params?: NodeMapParams }) {
  const layout = params?.layout ?? 'tree';
  const seed = params?.seed ?? 0;
  const attachment = params?.attachment;

  const nodes = useMemo(() => generateNodes(layout, seed), [layout, seed]);
  const edges = useMemo(() => generateEdges(nodes, layout), [nodes, layout]);

  return (
    <div className="nodemap" data-layout={layout}>
      <header className="nodemap-header">
        <span className="nodemap-title">Node Map</span>
        <span className="nodemap-layout">layout: {layout}</span>
        {attachment && (
          <span className="nodemap-attachment">
            attached to {attachment.kind}: {attachment.id}
          </span>
        )}
      </header>
      <svg className="nodemap-canvas" viewBox="0 0 600 360" role="img" aria-label={`Node map (${layout})`}>
        {edges.map((e, i) => (
          <line
            key={`e-${i}`}
            x1={e.x1}
            y1={e.y1}
            x2={e.x2}
            y2={e.y2}
            className="nodemap-edge"
          />
        ))}
        {nodes.map((n, i) => (
          <g key={`n-${i}`} transform={`translate(${n.x}, ${n.y})`}>
            <circle r="14" className="nodemap-node" />
            <text className="nodemap-label">{n.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

interface Node {
  x: number;
  y: number;
  label: string;
}

function generateNodes(layout: NonNullable<NodeMapParams['layout']>, seed: number): Node[] {
  const labels = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ'];
  if (layout === 'tree') {
    return [
      { x: 300, y: 60, label: labels[0]! },
      { x: 150, y: 160, label: labels[1]! },
      { x: 450, y: 160, label: labels[2]! },
      { x: 80, y: 270, label: labels[3]! },
      { x: 220, y: 270, label: labels[4]! },
      { x: 380, y: 270, label: labels[5]! },
      { x: 520, y: 270, label: labels[6]! },
    ];
  }
  if (layout === 'grid') {
    return labels.slice(0, 8).map((label, i) => ({
      x: 120 + (i % 4) * 130,
      y: 100 + Math.floor(i / 4) * 140,
      label,
    }));
  }
  // force-ish: deterministic pseudo-random.
  return labels.map((label, i) => {
    const t = i * 0.7 + seed * 0.13;
    return {
      x: 300 + Math.cos(t * 1.7) * (140 - i * 8),
      y: 180 + Math.sin(t * 2.3) * (110 - i * 6),
      label,
    };
  });
}

interface Edge { x1: number; y1: number; x2: number; y2: number }

function generateEdges(nodes: Node[], layout: NonNullable<NodeMapParams['layout']>): Edge[] {
  if (layout === 'tree') {
    return [
      { from: 0, to: 1 }, { from: 0, to: 2 },
      { from: 1, to: 3 }, { from: 1, to: 4 },
      { from: 2, to: 5 }, { from: 2, to: 6 },
    ].map(({ from, to }) => ({
      x1: nodes[from]!.x, y1: nodes[from]!.y,
      x2: nodes[to]!.x, y2: nodes[to]!.y,
    }));
  }
  if (layout === 'grid') {
    const e: Edge[] = [];
    for (let i = 0; i < nodes.length; i++) {
      if (i % 4 < 3) {
        e.push({ x1: nodes[i]!.x, y1: nodes[i]!.y, x2: nodes[i + 1]!.x, y2: nodes[i + 1]!.y });
      }
      if (i + 4 < nodes.length) {
        e.push({ x1: nodes[i]!.x, y1: nodes[i]!.y, x2: nodes[i + 4]!.x, y2: nodes[i + 4]!.y });
      }
    }
    return e;
  }
  // force: connect each to nearest 2 by index.
  const e: Edge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    e.push({ x1: nodes[i]!.x, y1: nodes[i]!.y, x2: nodes[i + 1]!.x, y2: nodes[i + 1]!.y });
  }
  return e;
}
