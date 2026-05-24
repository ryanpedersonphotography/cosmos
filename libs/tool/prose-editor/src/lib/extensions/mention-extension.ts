import Mention from '@tiptap/extension-mention';
import type { EntityKind } from '../types';

const ENTITY_COLORS: Record<EntityKind, string> = {
  character: 'hsl(var(--shell-accent) / 0.15)',
  scene: 'var(--shell-bg-3-color)',
  location: 'var(--shell-bg-4-color)',
};

export function createMentionExtension(kind: EntityKind) {
  return Mention.configure({
    HTMLAttributes: {
      class: `prose-mention prose-mention--${kind}`,
      'data-entity-kind': kind,
      style: `background: ${ENTITY_COLORS[kind]}; padding: 1px 4px; border-radius: 3px; font-weight: 500;`,
    },
    suggestion: {
      char: '@',
      allowSpaces: true,
    },
  });
}
