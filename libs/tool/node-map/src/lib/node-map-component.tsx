import { useCallback } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Connection,
  type NodeChange,
  type EdgeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { Panel, Toolbar, useVersionedStorage } from '@cosmos/shell-system';
import type { NodeMapParams, NodeMapState } from './types';

const DEFAULT_STATE: NodeMapState = { nodes: [], edges: [] };

let nextNodeId = 1;

export function NodeMapComponent({ params }: { params?: NodeMapParams }) {
  const instanceId = params?.instanceId ?? 'default';
  const storageKey = `cosmos.tool.node-map.${instanceId}`;

  const [state, setState] = useVersionedStorage<NodeMapState>(
    storageKey,
    {
      nodes: params?.initialNodes ?? DEFAULT_STATE.nodes,
      edges: params?.initialEdges ?? DEFAULT_STATE.edges,
    },
    {
      currentVersion: 1,
      migrate: (legacy: unknown, _fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'nodes' in legacy &&
          'edges' in legacy &&
          Array.isArray((legacy as NodeMapState).nodes) &&
          Array.isArray((legacy as NodeMapState).edges)
        ) {
          return legacy as NodeMapState;
        }
        return null;
      },
    },
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setState((prev) => ({
        ...prev,
        nodes: applyNodeChanges(changes, prev.nodes),
      }));
    },
    [setState],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setState((prev) => ({
        ...prev,
        edges: applyEdgeChanges(changes, prev.edges),
      }));
    },
    [setState],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setState((prev) => ({
        ...prev,
        edges: addEdge(connection, prev.edges),
      }));
    },
    [setState],
  );

  const addNode = useCallback(() => {
    const id = `node-${Date.now()}-${nextNodeId++}`;
    const newNode: Node = {
      id,
      type: 'default',
      position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      data: { label: `Node ${nextNodeId - 1}` },
    };
    setState((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
  }, [setState]);

  const clearGraph = useCallback(() => {
    setState({ nodes: [], edges: [] });
  }, [setState]);

  return (
    <Panel>
      <Panel.Header
        title="Node Map"
        actions={
          <Toolbar>
            <Toolbar.Item onClick={addNode} data-testid="add-node-btn">
              + Node
            </Toolbar.Item>
            <Toolbar.Item onClick={clearGraph} data-testid="clear-graph-btn">
              Clear
            </Toolbar.Item>
          </Toolbar>
        }
      />
      <Panel.Body flush noScroll>
        <ReactFlowProvider>
          <ReactFlow
            nodes={state.nodes}
            edges={state.edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            fitView
          >
            <Background />
            <Controls />
          </ReactFlow>
        </ReactFlowProvider>
      </Panel.Body>
    </Panel>
  );
}
