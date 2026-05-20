import type { Node, Edge } from '@xyflow/react';

export interface NodeMapParams {
  /**
   * Initial nodes seed. Once the user modifies the graph, the persisted
   * state (per-instance via useVersionedStorage) takes precedence.
   */
  initialNodes?: Node[];

  /** Initial edges seed. Same precedence semantics as initialNodes. */
  initialEdges?: Edge[];

  /**
   * Per-panel-instance id. Provided by the dock. Used as the
   * useVersionedStorage key suffix so two NodeMap instances don't stomp.
   */
  instanceId: string;
}

/** State persisted to localStorage. Versioned so future schema changes can migrate cleanly. */
export interface NodeMapState {
  nodes: Node[];
  edges: Edge[];
}
