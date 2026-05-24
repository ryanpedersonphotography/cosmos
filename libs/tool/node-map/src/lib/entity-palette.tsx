import { useDragSource } from '@cosmos/drop-slot';
import { Card } from '@cosmos/card';
import type { Entity } from './types';

const SCENES: Entity[] = [
  { id: 's1', name: 'The Arrival', kind: 'scene' },
  { id: 's2', name: 'The Duel', kind: 'scene' },
  { id: 's3', name: 'The Escape', kind: 'scene' },
];

const CHARACTERS: Entity[] = [
  { id: 'c1', name: 'Elara', kind: 'character' },
  { id: 'c2', name: 'Kael', kind: 'character' },
  { id: 'c3', name: 'Maren', kind: 'character' },
];

const LOCATIONS: Entity[] = [
  { id: 'l1', name: 'Sky Harbor', kind: 'location' },
  { id: 'l2', name: 'The Undercroft', kind: 'location' },
];

function DraggableEntity({ entity }: { entity: Entity }) {
  const { ref, isDragging } = useDragSource({
    type: entity.kind,
    data: entity,
    externalData: () => ({
      'text/plain': JSON.stringify({ ...entity, _source: 'entity-palette' }),
    }),
  });
  return (
    <div ref={ref} style={{ opacity: isDragging ? 0.4 : 1, cursor: 'grab' }}>
      <Card size="sm" interactive>
        <Card.Header>
          <Card.Title>{entity.name}</Card.Title>
        </Card.Header>
        <Card.Description>{entity.kind}</Card.Description>
      </Card>
    </div>
  );
}

function EntityGroup({ label, entities }: { label: string; entities: Entity[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: 'var(--shell-fg-muted-color)',
        padding: '0 2px',
      }}>
        {label}
      </div>
      {entities.map((e) => (
        <DraggableEntity key={e.id} entity={e} />
      ))}
    </div>
  );
}

export function EntityPalette() {
  return (
    <div style={{
      width: 170,
      flexShrink: 0,
      padding: 8,
      borderRight: '1px solid var(--shell-border-color)',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    }}>
      <EntityGroup label="Scenes" entities={SCENES} />
      <EntityGroup label="Characters" entities={CHARACTERS} />
      <EntityGroup label="Locations" entities={LOCATIONS} />
    </div>
  );
}
