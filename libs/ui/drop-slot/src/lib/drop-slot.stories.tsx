import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card } from '@cosmos/card';
import { DropIndicator } from './drop-indicator';
import { useDropSlot } from './use-drop-slot';
import { useDragSource } from './use-drag-source';

interface Entity {
  id: string;
  name: string;
  kind: string;
}

const meta: Meta<typeof DropIndicator> = {
  title: 'Legacy/UI/DropSlot',
  component: DropIndicator,
  tags: ['legacy', '!manifest', '!test', '!autodocs'],
  parameters: {
    cosmos: {
      status: 'legacy' as const,
      note: 'Legacy implementation kept for migration comparison. Do not use for new work.',
    },
  },
};
export default meta;
type Story = StoryObj<typeof DropIndicator>;

function DraggableEntity({ entity }: { entity: Entity }) {
  const { ref, isDragging } = useDragSource({ type: entity.kind, data: entity });
  return (
    <div ref={ref} style={{ opacity: isDragging ? 0.4 : 1, cursor: 'grab' }}>
      <Card size="sm" interactive>
        <Card.Header>
          <Card.Title>{entity.name}</Card.Title>
        </Card.Header>
        <Card.Description>Kind: {entity.kind}</Card.Description>
      </Card>
    </div>
  );
}

function SingleDropDemo() {
  const [dropped, setDropped] = useState<Entity | null>(null);
  const slot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: dropped ? [dropped] : [],
    onDrop: (item) => setDropped(item),
    onReplace: (incoming) => setDropped(incoming),
  });

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 200 }}>
        <strong>Palette</strong>
        <DraggableEntity entity={{ id: 's1', name: 'The Arrival', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 's2', name: 'The Duel', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 'c1', name: 'Elara', kind: 'character' }} />
      </div>
      <div style={{ width: 260 }}>
        <strong>Scene Slot (accepts: scene)</strong>
        <DropIndicator
          ref={slot.ref}
          isOver={slot.isOver}
          canDrop={slot.canDrop}
          isRejected={slot.isRejected}
          style={{ marginTop: 8 }}
        >
          {dropped ? dropped.name : 'Drop a scene here'}
        </DropIndicator>
      </div>
    </div>
  );
}

export const SingleDrop: Story = {
  render: () => <SingleDropDemo />,
};

function MultiUniqueDemo() {
  const [items, setItems] = useState<Entity[]>([]);
  const slot = useDropSlot<Entity>({
    accept: 'character',
    cardinality: 'multi',
    unique: true,
    items,
    getItemId: (e) => e.id,
    onDrop: (item) => setItems((prev) => [...prev, item]),
  });

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 200 }}>
        <strong>Characters</strong>
        <DraggableEntity entity={{ id: 'c1', name: 'Elara', kind: 'character' }} />
        <DraggableEntity entity={{ id: 'c2', name: 'Kael', kind: 'character' }} />
        <DraggableEntity entity={{ id: 'c3', name: 'Maren', kind: 'character' }} />
      </div>
      <div style={{ width: 260 }}>
        <strong>Cast (unique characters only)</strong>
        <DropIndicator
          ref={slot.ref}
          isOver={slot.isOver}
          canDrop={slot.canDrop}
          isRejected={slot.isRejected}
          style={{ marginTop: 8 }}
        >
          {items.length === 0
            ? 'Drop characters here'
            : items.map((i) => <div key={i.id}>{i.name}</div>)}
        </DropIndicator>
      </div>
    </div>
  );
}

export const MultiUnique: Story = {
  render: () => <MultiUniqueDemo />,
};

function ReplaceDemo() {
  const [scene, setScene] = useState<Entity>({ id: 's1', name: 'The Arrival', kind: 'scene' });
  const [lastReplaced, setLastReplaced] = useState<string | null>(null);
  const slot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: [scene],
    onDrop: (item) => setScene(item),
    onReplace: (incoming, replaced) => {
      setLastReplaced(replaced.name);
      setScene(incoming);
    },
  });

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 200 }}>
        <strong>Scenes</strong>
        <DraggableEntity entity={{ id: 's2', name: 'The Duel', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 's3', name: 'The Escape', kind: 'scene' }} />
      </div>
      <div style={{ width: 260 }}>
        <strong>Current scene (drop to replace)</strong>
        <DropIndicator
          ref={slot.ref}
          isOver={slot.isOver}
          canDrop={slot.canDrop}
          isRejected={slot.isRejected}
          style={{ marginTop: 8 }}
        >
          {scene.name}
        </DropIndicator>
        {lastReplaced && (
          <div style={{ marginTop: 8, fontSize: 12, color: 'gray' }}>
            Replaced: {lastReplaced}
          </div>
        )}
      </div>
    </div>
  );
}

export const ReplaceSemantic: Story = {
  render: () => <ReplaceDemo />,
};

function RejectedDemo() {
  const slot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: [],
    canAccept: (item) => item.id !== 'forbidden',
    onDrop: () => {},
  });

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 200 }}>
        <strong>Drag sources</strong>
        <DraggableEntity entity={{ id: 'ok', name: 'Valid Scene', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 'forbidden', name: 'Forbidden Scene', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 'c1', name: 'Elara (wrong type)', kind: 'character' }} />
      </div>
      <div style={{ width: 260 }}>
        <strong>Slot (rejects &quot;forbidden&quot; + wrong types)</strong>
        <DropIndicator
          ref={slot.ref}
          isOver={slot.isOver}
          canDrop={slot.canDrop}
          isRejected={slot.isRejected}
          style={{ marginTop: 8 }}
        >
          Drop a valid scene here
        </DropIndicator>
      </div>
    </div>
  );
}

export const RejectedDrop: Story = {
  render: () => <RejectedDemo />,
};

function MultiSlotDemo() {
  const [scene, setScene] = useState<Entity | null>(null);
  const [characters, setCharacters] = useState<Entity[]>([]);
  const [location, setLocation] = useState<Entity | null>(null);

  const sceneSlot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: scene ? [scene] : [],
    onDrop: (item) => setScene(item),
    onReplace: (incoming) => setScene(incoming),
  });

  const characterSlot = useDropSlot<Entity>({
    accept: 'character',
    cardinality: 'multi',
    unique: true,
    items: characters,
    getItemId: (e) => e.id,
    onDrop: (item) => setCharacters((prev) => [...prev, item]),
  });

  const locationSlot = useDropSlot<Entity>({
    accept: 'location',
    cardinality: 'single',
    items: location ? [location] : [],
    onDrop: (item) => setLocation(item),
    onReplace: (incoming) => setLocation(incoming),
  });

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 200 }}>
        <strong>Entity palette</strong>
        <DraggableEntity entity={{ id: 's1', name: 'The Arrival', kind: 'scene' }} />
        <DraggableEntity entity={{ id: 'c1', name: 'Elara', kind: 'character' }} />
        <DraggableEntity entity={{ id: 'c2', name: 'Kael', kind: 'character' }} />
        <DraggableEntity entity={{ id: 'l1', name: 'Sky Harbor', kind: 'location' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 260 }}>
        <div>
          <strong>Scene</strong>
          <DropIndicator
            ref={sceneSlot.ref}
            isOver={sceneSlot.isOver}
            canDrop={sceneSlot.canDrop}
            isRejected={sceneSlot.isRejected}
            style={{ marginTop: 4 }}
          >
            {scene ? scene.name : 'Drop a scene'}
          </DropIndicator>
        </div>
        <div>
          <strong>Characters</strong>
          <DropIndicator
            ref={characterSlot.ref}
            isOver={characterSlot.isOver}
            canDrop={characterSlot.canDrop}
            isRejected={characterSlot.isRejected}
            style={{ marginTop: 4 }}
          >
            {characters.length === 0
              ? 'Drop characters'
              : characters.map((c) => <div key={c.id}>{c.name}</div>)}
          </DropIndicator>
        </div>
        <div>
          <strong>Location</strong>
          <DropIndicator
            ref={locationSlot.ref}
            isOver={locationSlot.isOver}
            canDrop={locationSlot.canDrop}
            isRejected={locationSlot.isRejected}
            style={{ marginTop: 4 }}
          >
            {location ? location.name : 'Drop a location'}
          </DropIndicator>
        </div>
      </div>
    </div>
  );
}

export const MultipleSlotsOnSurface: Story = {
  render: () => <MultiSlotDemo />,
};
