import { useState, useRef, useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import {
  useDisclosure,
  Reveal,
  useTooltip,
  Tooltip,
  useDialog,
  Dialog,
} from '@cosmos/shell-system';
import { Card } from './card';

const meta: Meta<typeof Card> = {
  title: 'Legacy/UI/Card',
  component: Card,
  tags: ['legacy', '!manifest', '!test', '!autodocs'],
  parameters: {
    cosmos: {
      status: 'legacy' as const,
      note: 'Legacy implementation kept for migration comparison. Do not use for new work.',
    },
  },
};
export default meta;
type Story = StoryObj<typeof Card>;

/* ------------------------------------------------------------------ */
/* 1. Default variant                                                  */
/* ------------------------------------------------------------------ */
export const Default: Story = {
  render: () => (
    <Card style={{ maxWidth: 320 }}>
      <Card.Header>
        <Card.Title>Default Card</Card.Title>
      </Card.Header>
      <Card.Description>
        A simple card with the default flat variant and standard padding.
      </Card.Description>
      <Card.Content>
        <p style={{ margin: 0 }}>Card body content goes here.</p>
      </Card.Content>
      <Card.Footer>
        <span>Footer</span>
      </Card.Footer>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 2. Outlined variant                                                 */
/* ------------------------------------------------------------------ */
export const Outlined: Story = {
  render: () => (
    <Card variant="outlined" style={{ maxWidth: 320 }}>
      <Card.Header>
        <Card.Title>Outlined Card</Card.Title>
      </Card.Header>
      <Card.Description>
        Stronger border, no elevation. Good for lists and grids.
      </Card.Description>
      <Card.Content>
        <p style={{ margin: 0 }}>Content area.</p>
      </Card.Content>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 3. Elevated variant                                                 */
/* ------------------------------------------------------------------ */
export const Elevated: Story = {
  render: () => (
    <Card variant="elevated" style={{ maxWidth: 320 }}>
      <Card.Header>
        <Card.Title>Elevated Card</Card.Title>
      </Card.Header>
      <Card.Description>
        Shadow-lifted surface. No visible border.
      </Card.Description>
      <Card.Content>
        <p style={{ margin: 0 }}>Floating content.</p>
      </Card.Content>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 4. Sizes — sm, default, lg                                          */
/* ------------------------------------------------------------------ */
export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <Card key={size} size={size} variant="outlined" style={{ width: 220 }}>
          <Card.Header>
            <Card.Title>Size: {size}</Card.Title>
          </Card.Header>
          <Card.Content>
            <p style={{ margin: 0 }}>Padding scales with size.</p>
          </Card.Content>
        </Card>
      ))}
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* 5. Interactive — hover / focus / active states                      */
/* ------------------------------------------------------------------ */
export const Interactive: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['default', 'outlined', 'elevated'] as const).map((v) => (
        <button
          key={v}
          onClick={() => alert(`Clicked ${v}`)}
          style={{
            all: 'unset',
            width: 220,
            cursor: 'pointer',
            borderRadius: 'var(--shell-card-radius)',
          }}
        >
          <Card variant={v} interactive style={{ width: '100%' }}>
            <Card.Header>
              <Card.Title>Interactive</Card.Title>
            </Card.Header>
            <Card.Description>
              Variant: {v}. Wrapped in a native button.
            </Card.Description>
            <Card.Content>
              <p style={{ margin: 0 }}>Click or press Enter.</p>
            </Card.Content>
          </Card>
        </button>
      ))}
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* 6. Selected state                                                   */
/* ------------------------------------------------------------------ */
export const Selected: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <Card style={{ width: 220 }}>
        <Card.Header>
          <Card.Title>Normal</Card.Title>
        </Card.Header>
        <Card.Content>
          <p style={{ margin: 0 }}>Not selected</p>
        </Card.Content>
      </Card>
      <Card selected style={{ width: 220 }}>
        <Card.Header>
          <Card.Title>Selected</Card.Title>
        </Card.Header>
        <Card.Content>
          <p style={{ margin: 0 }}>Accent ring</p>
        </Card.Content>
      </Card>
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* 7. With Cover image                                                 */
/* ------------------------------------------------------------------ */
export const WithCover: Story = {
  render: () => (
    <Card style={{ maxWidth: 320 }}>
      <Card.Cover
        src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=640&h=200&fit=crop"
        alt="Mountain landscape"
        style={{ height: 160 }}
      />
      <Card.Header>
        <Card.Title>Mountain Vista</Card.Title>
      </Card.Header>
      <Card.Description>A card with a cover image at the top.</Card.Description>
      <Card.Footer>
        <span>Nature</span>
        <span style={{ marginLeft: 'auto' }}>2024</span>
      </Card.Footer>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 8. With Action slot (kebab menu)                                    */
/* ------------------------------------------------------------------ */
export const WithAction: Story = {
  render: () => (
    <Card style={{ maxWidth: 320 }}>
      <Card.Header>
        <Card.Title>Card with Action</Card.Title>
        <Card.Action>
          <button
            onClick={(e) => {
              e.stopPropagation();
              alert('Menu opened');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: 16,
              padding: '0 4px',
              opacity: 0.6,
            }}
            aria-label="More options"
          >
            &#x22EE;
          </button>
        </Card.Action>
      </Card.Header>
      <Card.Description>
        The action slot sits in the header, aligned right.
      </Card.Description>
      <Card.Content>
        <p style={{ margin: 0 }}>Content goes here.</p>
      </Card.Content>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 9. Card Grid (responsive)                                           */
/* ------------------------------------------------------------------ */
export const CardGrid: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 12,
      }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <Card key={i} variant="outlined" interactive>
          <Card.Header>
            <Card.Title>Item {i + 1}</Card.Title>
          </Card.Header>
          <Card.Content>
            <p style={{ margin: 0 }}>Grid card content.</p>
          </Card.Content>
          <Card.Footer>
            <span style={{ opacity: 0.5 }}>#{i + 1}</span>
          </Card.Footer>
        </Card>
      ))}
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* 10. Stacked List                                                    */
/* ------------------------------------------------------------------ */
export const StackedList: Story = {
  render: () => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        maxWidth: 400,
      }}
    >
      {[
        'Scene 1: The Arrival',
        'Scene 2: Confrontation',
        'Scene 3: Resolution',
      ].map((title) => (
        <Card key={title} size="sm" interactive>
          <Card.Header>
            <Card.Title>{title}</Card.Title>
            <Card.Action>
              <span style={{ fontSize: 10, opacity: 0.5 }}>DRAFT</span>
            </Card.Action>
          </Card.Header>
        </Card>
      ))}
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* 11. Dense Info Card                                                 */
/* ------------------------------------------------------------------ */
export const DenseInfoCard: Story = {
  render: () => (
    <Card size="sm" variant="outlined" style={{ maxWidth: 280 }}>
      <Card.Header>
        <Card.Title>Character Stats</Card.Title>
      </Card.Header>
      <Card.Content>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '4px 12px',
            fontSize: 11,
          }}
        >
          <span style={{ opacity: 0.6 }}>Strength</span>
          <span>14</span>
          <span style={{ opacity: 0.6 }}>Dexterity</span>
          <span>18</span>
          <span style={{ opacity: 0.6 }}>Constitution</span>
          <span>12</span>
          <span style={{ opacity: 0.6 }}>Intelligence</span>
          <span>16</span>
        </div>
      </Card.Content>
    </Card>
  ),
};

/* ------------------------------------------------------------------ */
/* 12. Empty State Card                                                */
/* ------------------------------------------------------------------ */
export const EmptyState: Story = {
  render: () => (
    <Card
      variant="outlined"
      style={{
        maxWidth: 360,
        textAlign: 'center',
        borderStyle: 'dashed',
      }}
    >
      <Card.Content>
        <p style={{ margin: '16px 0 8px', fontSize: 24, opacity: 0.3 }}>+</p>
        <p style={{ margin: 0, opacity: 0.5 }}>
          No items yet. Click to add one.
        </p>
      </Card.Content>
    </Card>
  ),
};

/* ================================================================== */
/* Phase 2 — Card + Shell-System Hook Composition                      */
/* ================================================================== */

/* ------------------------------------------------------------------ */
/* 13. Expandable Card — useDisclosure + Reveal                        */
/* ------------------------------------------------------------------ */
function ExpandableCardDemo() {
  const details = useDisclosure({ defaultOpen: false });
  return (
    <Card style={{ maxWidth: 360 }}>
      <Card.Header>
        <Card.Title>World: Aetheris</Card.Title>
        <Card.Action>
          <button
            {...details.getTriggerProps()}
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: 12,
              padding: '2px 6px',
              opacity: 0.7,
              borderRadius: 3,
            }}
          >
            {details.open ? 'Collapse' : 'Expand'}
          </button>
        </Card.Action>
      </Card.Header>
      <Card.Description>
        A high-fantasy realm of floating islands and arcane storms.
      </Card.Description>
      <Reveal open={details.open} mountPolicy="lazy">
        <Card.Content>
          <div
            style={{
              fontSize: 11,
              opacity: 0.7,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <p style={{ margin: 0 }}>
              <strong>Geography:</strong> Seven sky-islands connected by
              crystalline bridges
            </p>
            <p style={{ margin: 0 }}>
              <strong>Magic System:</strong> Aether channeling through resonance
              stones
            </p>
            <p style={{ margin: 0 }}>
              <strong>Conflict:</strong> The Shattered Concord vs. the Storm
              Weavers
            </p>
            <p style={{ margin: 0 }}>
              <strong>Era:</strong> Post-Sundering, 400 years after the Fall
            </p>
          </div>
        </Card.Content>
      </Reveal>
      <Card.Footer>
        <span style={{ opacity: 0.5 }}>4 sections</span>
      </Card.Footer>
    </Card>
  );
}

export const ExpandableCard: Story = {
  render: () => <ExpandableCardDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const expandBtn = canvas.getByText('Expand');
    await userEvent.click(expandBtn);
    await expect(canvas.getByText('Collapse')).toBeInTheDocument();
    await expect(canvas.getByText(/Geography/)).toBeInTheDocument();
    await userEvent.click(canvas.getByText('Collapse'));
    await expect(canvas.getByText('Expand')).toBeInTheDocument();
  },
};

/* ------------------------------------------------------------------ */
/* 14. Card with Tooltip                                               */
/* ------------------------------------------------------------------ */
function TooltipBadge({ label, tip }: { label: string; tip: string }) {
  const tooltip = useTooltip({ placement: 'top' });
  return (
    <>
      <span
        {...tooltip.getTriggerProps()}
        style={{
          display: 'inline-block',
          padding: '1px 6px',
          fontSize: 10,
          borderRadius: 3,
          background: 'hsl(var(--shell-accent) / 0.15)',
          color: 'hsl(var(--shell-accent))',
          cursor: 'default',
        }}
      >
        {label}
      </span>
      {tooltip.open && <Tooltip {...tooltip.getTooltipProps()}>{tip}</Tooltip>}
    </>
  );
}

function CardWithTooltipDemo() {
  return (
    <Card variant="outlined" style={{ maxWidth: 320 }}>
      <Card.Header>
        <Card.Title>Character: Elara Voss</Card.Title>
      </Card.Header>
      <Card.Content>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <TooltipBadge
            label="Protagonist"
            tip="Main POV character in Act I–III"
          />
          <TooltipBadge
            label="Mage"
            tip="Aether channeler, specializes in storm magic"
          />
          <TooltipBadge
            label="Act II"
            tip="Character arc peaks in Act II, scene 4"
          />
        </div>
      </Card.Content>
      <Card.Footer>
        <span style={{ opacity: 0.5 }}>Hover badges for details</span>
      </Card.Footer>
    </Card>
  );
}

export const CardWithTooltip: Story = {
  render: () => <CardWithTooltipDemo />,
};

/* ------------------------------------------------------------------ */
/* 15. Card with Dialog — delete confirmation                          */
/* ------------------------------------------------------------------ */
function CardWithDialogDemo() {
  const [deleted, setDeleted] = useState(false);
  const dialog = useDialog();

  if (deleted) {
    return (
      <Card
        variant="outlined"
        style={{ maxWidth: 320, textAlign: 'center', borderStyle: 'dashed' }}
      >
        <Card.Content>
          <p style={{ margin: 0, opacity: 0.4 }}>Card deleted.</p>
        </Card.Content>
      </Card>
    );
  }

  return (
    <>
      <Card variant="outlined" style={{ maxWidth: 320 }}>
        <Card.Header>
          <Card.Title>Scene: The Betrayal</Card.Title>
          <Card.Action>
            <button
              {...dialog.getTriggerProps()}
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--shell-status-err))',
                cursor: 'pointer',
                fontSize: 11,
                padding: '2px 6px',
              }}
            >
              Delete
            </button>
          </Card.Action>
        </Card.Header>
        <Card.Description>
          Kael reveals his true allegiance to the Storm Weavers.
        </Card.Description>
        <Card.Footer>
          <span style={{ opacity: 0.5 }}>Draft</span>
        </Card.Footer>
      </Card>
      {dialog.open && (
        <Dialog
          {...dialog.getDialogProps()}
          backdropProps={dialog.getBackdropProps()}
          aria-label="Confirm deletion"
        >
          <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>Delete Scene?</h3>
          <p style={{ margin: '0 0 16px', opacity: 0.7, fontSize: 12 }}>
            &quot;The Betrayal&quot; will be permanently removed. This action
            cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              onClick={dialog.hide}
              style={{
                padding: '4px 12px',
                background: 'none',
                border: '1px solid var(--shell-border-color)',
                color: 'inherit',
                borderRadius: 3,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setDeleted(true);
                dialog.hide();
              }}
              style={{
                padding: '4px 12px',
                background: 'hsl(var(--shell-status-err))',
                border: 'none',
                color: '#fff',
                borderRadius: 3,
                cursor: 'pointer',
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export const CardWithDialog: Story = {
  render: () => <CardWithDialogDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Delete'));
    const body = within(document.body);
    await expect(body.getByText('Delete Scene?')).toBeInTheDocument();
    await userEvent.click(body.getByText('Cancel'));
    await expect(canvas.getByText('Scene: The Betrayal')).toBeInTheDocument();
  },
};

/* ------------------------------------------------------------------ */
/* 16. Card with Context Menu                                          */
/* ------------------------------------------------------------------ */
function CardWithContextMenuDemo() {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenu(null);
      }
    };
    const closeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', closeKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', closeKey);
    };
  }, [menu]);

  const action = (label: string) => {
    setLog((prev) => [...prev, label]);
    setMenu(null);
  };

  return (
    <div style={{ position: 'relative' }}>
      <Card
        variant="outlined"
        interactive
        style={{ maxWidth: 320 }}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        <Card.Header>
          <Card.Title>Chapter 3: The Storm</Card.Title>
        </Card.Header>
        <Card.Description>Right-click for context menu.</Card.Description>
        <Card.Footer>
          <span style={{ opacity: 0.5, fontSize: 10 }}>
            {log.length > 0 ? `Last: ${log[log.length - 1]}` : 'No actions yet'}
          </span>
        </Card.Footer>
      </Card>
      {menu && (
        <div
          ref={menuRef}
          role="menu"
          style={{
            position: 'fixed',
            top: menu.y,
            left: menu.x,
            background: 'var(--shell-bg-3-color)',
            border: '1px solid var(--shell-border-strong-color)',
            borderRadius: 4,
            padding: '4px 0',
            minWidth: 160,
            zIndex: 'var(--shell-z-popup)',
            boxShadow: 'var(--shell-card-shadow-2)',
          }}
        >
          {['Duplicate', 'Archive', 'Delete'].map((label) => (
            <button
              key={label}
              role="menuitem"
              onClick={() => action(label)}
              style={{
                display: 'block',
                width: '100%',
                padding: '6px 12px',
                background: 'none',
                border: 'none',
                color:
                  label === 'Delete'
                    ? 'hsl(var(--shell-status-err))'
                    : 'var(--shell-fg-color)',
                fontSize: 12,
                textAlign: 'left',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLElement).style.background =
                  'var(--shell-bg-4-color)';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLElement).style.background = 'none';
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export const CardWithContextMenu: Story = {
  render: () => <CardWithContextMenuDemo />,
};

/* ------------------------------------------------------------------ */
/* 17. Selectable Card List — click / shift-click multi-select         */
/* ------------------------------------------------------------------ */
function SelectableCardListDemo() {
  const items = [
    'The Arrival',
    'First Contact',
    'The Betrayal',
    'Storm Breaking',
    'Resolution',
  ];
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const lastClicked = useRef<number | null>(null);

  const handleClick = (index: number, e: React.MouseEvent) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (e.shiftKey && lastClicked.current !== null) {
        const start = Math.min(lastClicked.current, index);
        const end = Math.max(lastClicked.current, index);
        for (let i = start; i <= end; i++) next.add(i);
      } else {
        if (next.has(index)) next.delete(index);
        else next.add(index);
      }
      return next;
    });
    lastClicked.current = index;
  };

  return (
    <div style={{ maxWidth: 360 }}>
      <p style={{ fontSize: 11, opacity: 0.5, margin: '0 0 8px' }}>
        Click to select. Shift+click for range. {selected.size} selected.
      </p>
      <div
        role="listbox"
        aria-label="Scenes"
        aria-multiselectable="true"
        style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
      >
        {items.map((title, i) => (
          <div
            key={title}
            role="option"
            aria-selected={selected.has(i)}
            tabIndex={0}
            onClick={(e) => handleClick(i, e)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClick(i, e as unknown as React.MouseEvent);
              }
            }}
            style={{ all: 'unset', cursor: 'pointer' }}
          >
            <Card size="sm" interactive selected={selected.has(i)}>
              <Card.Header>
                <Card.Title>{title}</Card.Title>
                <Card.Action>
                  <span style={{ fontSize: 10, opacity: 0.4 }}>
                    Scene {i + 1}
                  </span>
                </Card.Action>
              </Card.Header>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

export const SelectableCardList: Story = {
  render: () => <SelectableCardListDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const firstOption = canvas
      .getByText('The Arrival')
      .closest('[role="option"]')!;
    await userEvent.click(firstOption);
    await expect(firstOption).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByText(/1 selected/)).toBeInTheDocument();
    const thirdOption = canvas
      .getByText('The Betrayal')
      .closest('[role="option"]')!;
    await userEvent.click(thirdOption);
    await expect(thirdOption).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByText(/2 selected/)).toBeInTheDocument();
  },
};

/* ------------------------------------------------------------------ */
/* 18. Card with Inline Edit                                           */
/* ------------------------------------------------------------------ */
function InlineEditCardDemo() {
  const [title, setTitle] = useState('Double-click to edit me');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commit = () => {
    setTitle(draft);
    setEditing(false);
  };

  const cancel = () => {
    setDraft(title);
    setEditing(false);
  };

  return (
    <Card variant="outlined" style={{ maxWidth: 360 }}>
      <Card.Header>
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') cancel();
            }}
            onBlur={commit}
            style={{
              flex: 1,
              background: 'var(--shell-bg-4-color)',
              border: '1px solid hsl(var(--shell-accent))',
              borderRadius: 3,
              color: 'var(--shell-fg-color)',
              fontSize: 'var(--shell-text-md)',
              fontWeight: 600,
              padding: '2px 4px',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
        ) : (
          <Card.Title
            onDoubleClick={() => {
              setDraft(title);
              setEditing(true);
            }}
            style={{ cursor: 'text' }}
          >
            {title}
          </Card.Title>
        )}
      </Card.Header>
      <Card.Description>
        Double-click the title to edit. Enter to save, Escape to cancel.
      </Card.Description>
      <Card.Footer>
        <span style={{ opacity: 0.4, fontSize: 10 }}>
          {editing ? 'Editing...' : 'Saved'}
        </span>
      </Card.Footer>
    </Card>
  );
}

export const InlineEditCard: Story = {
  render: () => <InlineEditCardDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByText('Double-click to edit me');
    await userEvent.dblClick(title);
    const input = canvas.getByDisplayValue('Double-click to edit me');
    await expect(input).toBeInTheDocument();
    await userEvent.clear(input);
    await userEvent.type(input, 'New Title');
    await userEvent.keyboard('{Escape}');
    await expect(
      canvas.getByText('Double-click to edit me'),
    ).toBeInTheDocument();
    await userEvent.dblClick(canvas.getByText('Double-click to edit me'));
    const input2 = canvas.getByDisplayValue('Double-click to edit me');
    await userEvent.clear(input2);
    await userEvent.type(input2, 'Committed Title');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('Committed Title')).toBeInTheDocument();
  },
};
