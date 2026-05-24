import {
  useState,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react';
import type { SuggestionProps, SuggestionKeyDownProps } from '@tiptap/suggestion';
import type { SlashCommandItem } from './extensions';

interface SlashCommandPopupProps {
  items: SlashCommandItem[];
  command: SuggestionProps['command'];
}

export interface SlashCommandPopupRef {
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
}

const SlashCommandPopup = forwardRef<SlashCommandPopupRef, SlashCommandPopupProps>(
  function SlashCommandPopup({ items, command }, ref) {
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    const selectItem = useCallback(
      (index: number) => {
        const item = items[index];
        if (item) command(item);
      },
      [items, command],
    );

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }: SuggestionKeyDownProps) => {
        if (event.key === 'ArrowUp') {
          setSelectedIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
          return true;
        }
        if (event.key === 'ArrowDown') {
          setSelectedIndex((i) => (i >= items.length - 1 ? 0 : i + 1));
          return true;
        }
        if (event.key === 'Enter') {
          selectItem(selectedIndex);
          return true;
        }
        return false;
      },
    }));

    if (items.length === 0) return null;

    return (
      <div
        className="prose-slash-popup"
        role="listbox"
        aria-label="Slash commands"
      >
        {items.map((item, i) => (
          <button
            key={item.id}
            className="prose-slash-popup-item"
            role="option"
            aria-selected={i === selectedIndex}
            data-selected={i === selectedIndex || undefined}
            onClick={() => selectItem(i)}
          >
            <span className="prose-slash-popup-label">{item.label}</span>
            <span className="prose-slash-popup-desc">{item.description}</span>
          </button>
        ))}
      </div>
    );
  },
);

export { SlashCommandPopup };

export function createSlashCommandRenderer() {
  return () => {
    let popupEl: HTMLDivElement | null = null;
    let reactRoot: ReturnType<typeof import('react-dom/client').createRoot> | null = null;
    let popupRef: SlashCommandPopupRef | null = null;

    return {
      onStart: (props: SuggestionProps<SlashCommandItem>) => {
        popupEl = document.createElement('div');
        popupEl.style.position = 'absolute';
        popupEl.style.zIndex = '50';

        const rect = props.clientRect?.();
        if (rect) {
          popupEl.style.left = `${rect.left}px`;
          popupEl.style.top = `${rect.bottom + 4}px`;
        }
        document.body.appendChild(popupEl);

        void import('react-dom/client').then(({ createRoot }) => {
          if (!popupEl) return;
          const root = createRoot(popupEl);
          root.render(
            <SlashCommandPopup
              ref={(r) => { popupRef = r; }}
              items={props.items}
              command={props.command}
            />,
          );
          reactRoot = root;
        });
      },

      onUpdate: (props: SuggestionProps<SlashCommandItem>) => {
        if (!popupEl || !reactRoot) return;
        const rect = props.clientRect?.();
        if (rect) {
          popupEl.style.left = `${rect.left}px`;
          popupEl.style.top = `${rect.bottom + 4}px`;
        }
        reactRoot.render(
          <SlashCommandPopup
            ref={(r) => { popupRef = r; }}
            items={props.items}
            command={props.command}
          />,
        );
      },

      onKeyDown: (props: SuggestionKeyDownProps) => {
        if (props.event.key === 'Escape') return true;
        return popupRef?.onKeyDown(props) ?? false;
      },

      onExit: () => {
        if (reactRoot) reactRoot.unmount();
        if (popupEl) popupEl.remove();
        popupEl = null;
        reactRoot = null;
        popupRef = null;
      },
    };
  };
}
