import { useCallback } from 'react';
import { Card } from '@cosmos/card';
import type { Beat } from './types';

export function BeatCard({
  beat,
  onClick,
}: {
  beat: Beat;
  onClick?: (beat: Beat) => void;
}) {
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick?.(beat);
      }
    },
    [onClick, beat],
  );

  return (
    <Card
      size="sm"
      interactive
      role="button"
      tabIndex={0}
      onClick={() => onClick?.(beat)}
      onKeyDown={handleKeyDown}
      style={{ cursor: 'pointer' }}
    >
      <Card.Header>
        <Card.Title>{beat.title}</Card.Title>
      </Card.Header>
      {beat.description && <Card.Description>{beat.description}</Card.Description>}
      {(beat.scene || beat.characters.length > 0) && (
        <Card.Content>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11 }}>
            {beat.scene && (
              <span style={{ color: 'var(--shell-fg-muted-color)' }}>
                Scene: {beat.scene}
              </span>
            )}
            {beat.characters.length > 0 && (
              <span style={{ color: 'var(--shell-fg-muted-color)' }}>
                {beat.characters.join(', ')}
              </span>
            )}
          </div>
        </Card.Content>
      )}
      {beat.labels.length > 0 && (
        <Card.Footer>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {beat.labels.map((l) => (
              <span
                key={l}
                style={{
                  display: 'inline-block',
                  padding: '1px 6px',
                  borderRadius: 3,
                  fontSize: 10,
                  fontWeight: 500,
                  background: 'var(--shell-bg-2-color)',
                  color: 'var(--shell-fg-muted-color)',
                }}
              >
                {l}
              </span>
            ))}
          </div>
        </Card.Footer>
      )}
    </Card>
  );
}
