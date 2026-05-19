import {
  ChevronDown,
  ChevronRight,
  Close,
  DragHandle,
  Folder,
  Gear,
  Info,
  Kebab,
  Plus,
  Play,
  Refresh,
  Reveal,
  useDisclosure,
} from 'shell-system';

const ICONS = [
  { name: 'Gear', Component: Gear },
  { name: 'Kebab', Component: Kebab },
  { name: 'ChevronDown', Component: ChevronDown },
  { name: 'ChevronRight', Component: ChevronRight },
  { name: 'Close', Component: Close },
  { name: 'Plus', Component: Plus },
  { name: 'Refresh', Component: Refresh },
  { name: 'DragHandle', Component: DragHandle },
  { name: 'Folder', Component: Folder },
  { name: 'Info', Component: Info },
  { name: 'Play', Component: Play },
];

/**
 * Collapsible "Icons" section using `useDisclosure` + `<Reveal>`.
 * Mounts on first open (`mountPolicy="lazy"`) and renders every
 * exported icon at least once so the icons primitive is visible.
 */
export function IconsGallery() {
  const disclosure = useDisclosure({ defaultOpen: true });
  const triggerProps = disclosure.getTriggerProps();
  const contentProps = disclosure.getContentProps();
  return (
    <div>
      <button
        {...triggerProps}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          width: '100%',
          padding: '0.4rem 0.5rem',
          background: 'transparent',
          color: 'inherit',
          border: 0,
          font: 'inherit',
          cursor: 'pointer',
        }}
      >
        {disclosure.open ? <ChevronDown /> : <ChevronRight />}
        <span>Icons</span>
      </button>
      <Reveal open={disclosure.open} mountPolicy="lazy" id={contentProps.id}>
        <div className="showcase-icon-grid">
          {ICONS.map(({ name, Component }) => (
            <div className="showcase-icon-cell" key={name}>
              <Component />
              <code>{name}</code>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
  );
}
