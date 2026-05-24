import type { NodeMapNode } from './types';
import type { Edge } from '@xyflow/react';

export const emptyGraph = { nodes: [] as NodeMapNode[], edges: [] as Edge[] };

export const smallGraph = {
  nodes: [
    { id: 'e1', type: 'entity', position: { x: 50, y: 50 }, data: { nodeKind: 'entity' as const, entityKind: 'scene' as const, label: 'Opening Scene', scene: null, characters: [], location: null } },
    { id: 'e2', type: 'entity', position: { x: 350, y: 100 }, data: { nodeKind: 'entity' as const, entityKind: 'character' as const, label: 'Elara', scene: null, characters: [], location: null } },
    { id: 'e3', type: 'entity', position: { x: 200, y: 250 }, data: { nodeKind: 'entity' as const, entityKind: 'location' as const, label: 'Sky Harbor', scene: null, characters: [], location: null } },
  ] satisfies NodeMapNode[],
  edges: [
    { id: 'e1-e2', source: 'e1', target: 'e2' },
    { id: 'e1-e3', source: 'e1', target: 'e3' },
  ] satisfies Edge[],
};

export const largeGraph = {
  nodes: Array.from({ length: 50 }, (_, i) => ({
    id: `n${i}`,
    type: 'entity',
    position: { x: (i % 10) * 150, y: Math.floor(i / 10) * 120 },
    data: { nodeKind: 'entity' as const, entityKind: (['scene', 'character', 'location'] as const)[i % 3], label: `Node ${i}`, scene: null, characters: [], location: null },
  })) satisfies NodeMapNode[],
  edges: Array.from({ length: 30 }, (_, i) => ({
    id: `edge-${i}`,
    source: `n${i}`,
    target: `n${i + 1}`,
  })) satisfies Edge[],
};
