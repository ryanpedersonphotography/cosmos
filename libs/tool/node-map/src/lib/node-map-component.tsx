import { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  Background,
  Controls,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Connection,
  type NodeChange,
  type EdgeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { Panel, Toolbar, useVersionedStorage } from '@cosmos/shell-system';
import type { NodeMapParams, NodeMapState, NodeMapNode, NodeMapNodeData, EntityKind } from './types';
import { NodeMapDispatchContext, type NodeMapDispatch } from './node-map-context';
import { NODE_TYPES } from './entity-node';
import { EntityPalette } from './entity-palette';

const DEFAULT_STATE: NodeMapState = { nodes: [], edges: [] };

let nextNodeId = 1;

function NodeMapCanvas({
  state,
  setState,
}: {
  state: NodeMapState;
  setState: (fn: (prev: NodeMapState) => NodeMapState) => void;
}) {
  const { screenToFlowPosition } = useReactFlow();

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setState((prev) => ({
        ...prev,
        nodes: applyNodeChanges(changes, prev.nodes) as NodeMapNode[],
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

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const target = event.target as HTMLElement;
      if (target.closest('.react-flow__node')) return;

      const raw = event.dataTransfer.getData('text/plain');
      if (!raw || raw.length > 4096) return;
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (parsed._source !== 'entity-palette') return;
        const VALID_KINDS = new Set(['scene', 'character', 'location']);
        if (
          typeof parsed.id !== 'string' || !parsed.id ||
          typeof parsed.name !== 'string' || !parsed.name ||
          typeof parsed.kind !== 'string' || !VALID_KINDS.has(parsed.kind)
        ) return;

        const position = screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });
        const newNode: NodeMapNode = {
          id: `entity-${Date.now()}-${nextNodeId++}`,
          type: 'entity',
          position,
          data: {
            nodeKind: 'entity',
            entityKind: parsed.kind as EntityKind,
            label: parsed.name as string,
            scene: null,
            characters: [],
            location: null,
          },
        };
        setState((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
      } catch {
        /* ignore non-JSON drops */
      }
    },
    [screenToFlowPosition, setState],
  );

  return (
    <ReactFlow
      nodes={state.nodes}
      edges={state.edges}
      nodeTypes={NODE_TYPES}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onDragOver={onDragOver}
      onDrop={onDrop}
      fitView
    >
      <Background />
      <Controls />
    </ReactFlow>
  );
}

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
      currentVersion: 2,
      migrate: (legacy: unknown, fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'nodes' in legacy &&
          'edges' in legacy &&
          Array.isArray((legacy as NodeMapState).nodes) &&
          Array.isArray((legacy as NodeMapState).edges)
        ) {
          const s = legacy as NodeMapState;
          if (fromVersion === 1) {
            return {
              nodes: s.nodes.map((n) => ({
                ...n,
                data: {
                  ...n.data,
                  nodeKind: (n.data as Record<string, unknown>).nodeKind ?? ('default' as const),
                },
              })) as NodeMapNode[],
              edges: s.edges,
            };
          }
          return s;
        }
        return null;
      },
    },
  );

  const addNode = useCallback(() => {
    const id = `node-${Date.now()}-${nextNodeId++}`;
    const newNode: NodeMapNode = {
      id,
      type: 'default',
      position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      data: { nodeKind: 'default', label: `Node ${nextNodeId - 1}` },
    };
    setState((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
  }, [setState]);

  const clearGraph = useCallback(() => {
    setState({ nodes: [], edges: [] });
  }, [setState]);

  const dispatch: NodeMapDispatch = useMemo(
    () => ({
      updateNodeData: (nodeId: string, patch: Record<string, unknown>) => {
        setState((prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) => {
            if (n.id !== nodeId || n.data.nodeKind !== 'entity') return n;
            return { ...n, data: { ...n.data, ...patch } as NodeMapNodeData };
          }),
        }));
      },
    }),
    [setState],
  );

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
        <div style={{ display: 'flex', height: '100%' }}>
          <EntityPalette />
          <div style={{ flex: 1, minWidth: 0 }}>
            <NodeMapDispatchContext.Provider value={dispatch}>
              <ReactFlowProvider>
                <NodeMapCanvas state={state} setState={setState} />
              </ReactFlowProvider>
            </NodeMapDispatchContext.Provider>
          </div>
        </div>
      </Panel.Body>
    </Panel>
  );
}
