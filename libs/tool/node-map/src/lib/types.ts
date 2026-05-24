import type { Node, Edge } from '@xyflow/react';

export type EntityKind = 'scene' | 'character' | 'location';

export interface Entity {
  id: string;
  name: string;
  kind: EntityKind;
}

export type NodeMapNodeData =
  | { nodeKind: 'default'; label: string }
  | {
      nodeKind: 'entity';
      entityKind: EntityKind;
      label: string;
      scene: Entity | null;
      characters: Entity[];
      location: Entity | null;
    };

export type NodeMapNode = Node<NodeMapNodeData>;

export interface NodeMapParams {
  initialNodes?: NodeMapNode[];
  initialEdges?: Edge[];
  instanceId: string;
}

export interface NodeMapState {
  nodes: NodeMapNode[];
  edges: Edge[];
}
