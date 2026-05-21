# @xyflow/react 12.10 Reference (React Flow)

> Package: `@xyflow/react` 12.10.x (renamed from `reactflow`)
> Cosmos context: Used in `libs/tool/node-map/` for the graph visualization tool.

---

## Setup

```tsx
import { ReactFlow, Background, Controls, MiniMap } from '@xyflow/react';
// Style import — in Tailwind 4 projects, import in global.css instead of App.tsx
import '@xyflow/react/dist/style.css';
```

---

## ReactFlow Component

### Controlled Flow (Recommended)

```tsx
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  addEdge,
  type OnConnect,
  type Node,
  type Edge,
} from '@xyflow/react';

const initialNodes: Node[] = [
  { id: '1', position: { x: 0, y: 0 }, data: { label: 'Node 1' } },
  { id: '2', position: { x: 200, y: 100 }, data: { label: 'Node 2' } },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
];

function Flow() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect: OnConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
```

### Key Props (Common)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `nodes` | `Node[]` | `[]` | Controlled nodes |
| `edges` | `Edge[]` | `[]` | Controlled edges |
| `onNodesChange` | `OnNodesChange` | — | Handle node mutations |
| `onEdgesChange` | `OnEdgesChange` | — | Handle edge mutations |
| `onConnect` | `OnConnect` | — | Handle new connections |
| `nodeTypes` | `NodeTypes` | — | Custom node component map (MEMO THIS) |
| `edgeTypes` | `EdgeTypes` | — | Custom edge component map (MEMO THIS) |
| `fitView` | `boolean` | — | Zoom to fit on load |
| `fitViewOptions` | `FitViewOptionsBase` | — | Padding, nodes to include |
| `colorMode` | `'light' \| 'dark'` | `'light'` | Color scheme |
| `minZoom` | `number` | `0.5` | Minimum zoom level |
| `maxZoom` | `number` | `2` | Maximum zoom level |

### Viewport Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `defaultViewport` | `Viewport` | `{ x:0, y:0, zoom:1 }` | Initial viewport |
| `viewport` | `Viewport` | — | Controlled viewport |
| `onViewportChange` | `fn` | — | Viewport update handler |
| `snapToGrid` | `boolean` | — | Snap nodes to grid |
| `snapGrid` | `[number, number]` | — | Grid spacing [x, y] |
| `translateExtent` | `CoordinateExtent` | — | Viewport pan limits |
| `preventScrolling` | `boolean` | `true` | Block page scroll |

### Interaction Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `nodesDraggable` | `boolean` | `true` | Enable dragging |
| `nodesConnectable` | `boolean` | `true` | Enable connections |
| `elementsSelectable` | `boolean` | `true` | Enable selection |
| `panOnDrag` | `boolean \| number[]` | `true` | Click-drag panning |
| `selectionOnDrag` | `boolean` | `false` | Box selection |
| `zoomOnScroll` | `boolean` | `true` | Scroll to zoom |
| `zoomOnPinch` | `boolean` | `true` | Pinch to zoom |
| `connectOnClick` | `boolean` | `true` | Click handles to connect |
| `connectionMode` | `'strict' \| 'loose'` | `'strict'` | Connection validation |

### Event Handlers

```tsx
<ReactFlow
  // Node events
  onNodeClick={(event, node) => {}}
  onNodeDoubleClick={(event, node) => {}}
  onNodeDragStart={(event, node, nodes) => {}}
  onNodeDrag={(event, node, nodes) => {}}
  onNodeDragStop={(event, node, nodes) => {}}
  onNodeContextMenu={(event, node) => {}}

  // Edge events
  onEdgeClick={(event, edge) => {}}
  onEdgeDoubleClick={(event, edge) => {}}
  onReconnect={(oldEdge, newConnection) => {}}

  // Connection events
  onConnect={(connection) => {}}
  onConnectStart={(event, params) => {}}
  onConnectEnd={(event) => {}}
  isValidConnection={(connection) => boolean}

  // Pane events
  onPaneClick={(event) => {}}
  onPaneContextMenu={(event) => {}}
  onMove={(event, viewport) => {}}

  // Selection
  onSelectionChange={({ nodes, edges }) => {}}

  // Lifecycle
  onInit={(instance) => {}}              // ReactFlow instance ready
  onError={(code, message) => {}}
  onDelete={({ nodes, edges }) => {}}
  onBeforeDelete={async ({ nodes, edges }) => boolean}  // Can abort
/>
```

---

## Node Types

### Node<T> Shape

```ts
type Node<T = Record<string, unknown>> = {
  id: string;
  position: { x: number; y: number };
  data: T;
  type?: string;            // Maps to nodeTypes key (default: 'default')
  measured?: {               // Set by React Flow after render (v12)
    width: number;
    height: number;
  };
  selected?: boolean;
  draggable?: boolean;
  connectable?: boolean;
  deletable?: boolean;
  parentId?: string;         // For nested/sub-flow nodes
  extent?: 'parent' | CoordinateExtent;
  style?: CSSProperties;
  className?: string;
  hidden?: boolean;
  zIndex?: number;
};
```

### Custom Node Component

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

type MyNodeData = { label: string; status: 'active' | 'idle' };

function MyNode({ data, selected }: NodeProps<Node<MyNodeData>>) {
  return (
    <div className={`custom-node ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Top} />
      <div>{data.label}</div>
      <span>{data.status}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

// IMPORTANT: Memoize nodeTypes to prevent infinite re-renders
const nodeTypes = useMemo(() => ({ myNode: MyNode }), []);

<ReactFlow nodeTypes={nodeTypes} nodes={nodes} /* ... */ />
```

---

## Edge Types

### Edge Shape

```ts
type Edge = {
  id: string;
  source: string;            // Source node id
  target: string;            // Target node id
  sourceHandle?: string;
  targetHandle?: string;
  type?: string;              // Maps to edgeTypes key
  animated?: boolean;
  label?: string | ReactNode;
  labelStyle?: CSSProperties;
  style?: CSSProperties;
  markerStart?: EdgeMarker;
  markerEnd?: EdgeMarker;
  data?: Record<string, unknown>;
};
```

### Custom Edge Component

```tsx
import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react';

function CustomEdge(props: EdgeProps) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = props;
  const [edgePath] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });

  return <BaseEdge path={edgePath} {...props} />;
}

const edgeTypes = useMemo(() => ({ custom: CustomEdge }), []);
```

Path utilities: `getBezierPath`, `getStraightPath`, `getSmoothStepPath`, `getSimpleBezierPath`.

---

## Handle Component

```tsx
import { Handle, Position } from '@xyflow/react';

<Handle
  type="source"              // 'source' | 'target'
  position={Position.Bottom} // Top | Right | Bottom | Left
  id="output-1"              // Required for multiple handles per node
  isConnectable={true}
  style={{ background: '#555' }}
  onConnect={(params) => {}}
/>
```

---

## Hooks

### useReactFlow

```tsx
import { useReactFlow } from '@xyflow/react';

function Toolbar() {
  const { fitView, setCenter, getNodes, getEdges, setNodes, setEdges,
          getNode, getViewport, setViewport, screenToFlowPosition,
          flowToScreenPosition, addNodes, addEdges, deleteElements,
          toObject, zoomIn, zoomOut } = useReactFlow();

  return (
    <>
      <button onClick={() => fitView({ padding: 0.2, duration: 300 })}>Fit</button>
      <button onClick={() => setCenter(0, 0, { zoom: 1.5 })}>Center</button>
      <button onClick={() => zoomIn({ duration: 300 })}>Zoom In</button>
    </>
  );
}
```

### useNodesState / useEdgesState

```tsx
const [nodes, setNodes, onNodesChange] = useNodesState<Node<MyData>>(initialNodes);
const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
```

### Other Hooks

```tsx
useOnSelectionChange({ onChange: ({ nodes, edges }) => {} });
useOnViewportChange({ onStart, onChange, onEnd });
useKeyPress('Meta+c');       // Returns boolean
useNodes();                  // Current nodes (read-only)
useEdges();                  // Current edges (read-only)
useStore(selector);          // Access internal store
useNodeId();                 // Get id inside custom node
```

---

## Sub-Components

### Background

```tsx
<Background
  variant="dots"             // 'dots' | 'lines' | 'cross'
  gap={16}
  size={1}
  color="#ccc"
/>
```

### Controls

```tsx
<Controls
  showZoom={true}
  showFitView={true}
  showInteractive={true}
  position="bottom-left"     // 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
/>
```

### MiniMap

```tsx
<MiniMap
  nodeStrokeWidth={3}
  zoomable
  pannable
  nodeColor={(node) => node.data.status === 'active' ? '#0f0' : '#888'}
/>
```

---

## Layout with dagre

```tsx
import dagre from '@dagrejs/dagre';

function getLayoutedElements(nodes: Node[], edges: Edge[], direction = 'TB') {
  const g = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 50, ranksep: 80 });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: 172, height: 36 });
  });
  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const pos = g.node(node.id);
    return { ...node, position: { x: pos.x - 86, y: pos.y - 18 } };
  });

  return { nodes: layoutedNodes, edges };
}
```

---

## Performance Tips

1. **Memoize `nodeTypes` and `edgeTypes`** — define outside component or wrap in `useMemo(() => {...}, [])`
2. **Dimensions**: After v12, dimensions are at `node.measured.width/height` (not `node.width/height`)
3. **Large graphs (1000+ nodes)**: Set `onlyRenderVisibleElements={true}`
4. **Avoid re-renders**: Use `useStore(selector)` with narrow selectors instead of `useNodes()`
5. **Virtualization**: React Flow already virtualizes — only visible nodes render
6. **Edge rendering**: `pathOptions` on step/smoothstep edges can reduce path calculations

---

## v12 Migration Notes (from reactflow)

```tsx
// Old
import ReactFlow from 'reactflow';
import 'reactflow/dist/style.css';

// New
import { ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';  // or in global.css for Tailwind 4

// Dimension access changed
// Old: node.width, node.height
// New: node.measured.width, node.measured.height
```
