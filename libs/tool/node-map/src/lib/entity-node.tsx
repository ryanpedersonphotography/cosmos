import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useDropSlot, DropIndicator } from '@cosmos/drop-slot';
import { useNodeMapDispatch } from './node-map-context';
import type { NodeMapNode, NodeMapNodeData, Entity } from './types';
import type { NodeTypes } from '@xyflow/react';

const KIND_COLORS: Record<string, string> = {
  scene: 'hsl(var(--shell-accent) / 0.15)',
  character: 'var(--shell-bg-3-color)',
  location: 'var(--shell-bg-4-color)',
};

function DefaultNodeComponent({ data }: { data: NodeMapNodeData }) {
  return (
    <div style={{ padding: '8px 12px', background: 'var(--shell-bg-2-color)', border: '1px solid var(--shell-border-color)', borderRadius: 6 }}>
      <Handle type="target" position={Position.Left} />
      {data.label}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

function EntityNodeInner({ id, data }: { id: string; data: Extract<NodeMapNodeData, { nodeKind: 'entity' }> }) {
  const dispatch = useNodeMapDispatch();

  const sceneSlot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: data.scene ? [data.scene] : [],
    onDrop: (item) => dispatch.updateNodeData(id, { scene: item }),
    onReplace: (incoming) => dispatch.updateNodeData(id, { scene: incoming }),
  });

  const characterSlot = useDropSlot<Entity>({
    accept: 'character',
    cardinality: 'multi',
    unique: true,
    items: data.characters,
    getItemId: (e) => e.id,
    onDrop: (item) =>
      dispatch.updateNodeData(id, { characters: [...data.characters, item] }),
  });

  const locationSlot = useDropSlot<Entity>({
    accept: 'location',
    cardinality: 'single',
    items: data.location ? [data.location] : [],
    onDrop: (item) => dispatch.updateNodeData(id, { location: item }),
    onReplace: (incoming) => dispatch.updateNodeData(id, { location: incoming }),
  });

  return (
    <div style={{
      background: 'var(--shell-bg-2-color)',
      border: '1px solid var(--shell-border-color)',
      borderRadius: 6,
      minWidth: 200,
      fontSize: 12,
    }}>
      <Handle type="target" position={Position.Left} />
      <div style={{
        padding: '6px 10px',
        borderBottom: '1px solid var(--shell-border-color)',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <span style={{
          padding: '1px 6px',
          borderRadius: 3,
          fontSize: 10,
          fontWeight: 600,
          background: KIND_COLORS[data.entityKind] ?? 'var(--shell-bg-3-color)',
          color: 'var(--shell-fg-color)',
        }}>
          {data.entityKind}
        </span>
        <span style={{ fontWeight: 600, color: 'var(--shell-fg-color)' }}>{data.label}</span>
      </div>
      <div className="nodrag" style={{ padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <DropIndicator
          ref={sceneSlot.ref}
          isOver={sceneSlot.isOver}
          canDrop={sceneSlot.canDrop}
          isRejected={sceneSlot.isRejected}
          style={{ fontSize: 10, minHeight: 24, padding: '2px 6px' }}
        >
          {data.scene ? `Scene: ${data.scene.name}` : 'Drop scene'}
        </DropIndicator>
        <DropIndicator
          ref={characterSlot.ref}
          isOver={characterSlot.isOver}
          canDrop={characterSlot.canDrop}
          isRejected={characterSlot.isRejected}
          style={{ fontSize: 10, minHeight: 24, padding: '2px 6px' }}
        >
          {data.characters.length > 0
            ? data.characters.map((c) => c.name).join(', ')
            : 'Drop characters'}
        </DropIndicator>
        <DropIndicator
          ref={locationSlot.ref}
          isOver={locationSlot.isOver}
          canDrop={locationSlot.canDrop}
          isRejected={locationSlot.isRejected}
          style={{ fontSize: 10, minHeight: 24, padding: '2px 6px' }}
        >
          {data.location ? `Location: ${data.location.name}` : 'Drop location'}
        </DropIndicator>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

function EntityNodeComponent({ id, data }: NodeProps<NodeMapNode>) {
  if (data.nodeKind !== 'entity') {
    return <DefaultNodeComponent data={data} />;
  }
  return <EntityNodeInner id={id} data={data} />;
}

export const NODE_TYPES: NodeTypes = {
  entity: EntityNodeComponent,
};
