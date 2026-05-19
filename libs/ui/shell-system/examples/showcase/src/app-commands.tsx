import * as React from 'react';
import {
  addDockPanel,
  useActiveView,
  useCommandRegistry,
  useToast,
  type DockviewApi,
} from 'shell-system';
import { registry } from './catalog';
import {
  STYLES,
  THEMES,
  type ModeName,
  type StyleName,
  type ThemeName,
} from './components/appearance-switcher';

interface AppCommandsProps {
  api: DockviewApi | null;
  theme: ThemeName;
  mode: ModeName;
  style: StyleName;
  onThemeChange: (theme: ThemeName) => void;
  onModeChange: (mode: ModeName) => void;
  onStyleChange: (style: StyleName) => void;
}

/**
 * Registers app-level commands inside the CommandRegistryProvider so
 * keybindings and the palette can dispatch them. The registration set
 * is fixed at mount; `run` and `when` thunks read the latest props /
 * active-view via a ref so changes don't churn the registry.
 */
export function AppCommands({
  api,
  theme,
  mode,
  style,
  onThemeChange,
  onModeChange,
  onStyleChange,
}: AppCommandsProps) {
  const { register } = useCommandRegistry();
  const { push } = useToast();
  const { activeViewId } = useActiveView();

  const ctxRef = React.useRef({
    api,
    theme,
    mode,
    style,
    onThemeChange,
    onModeChange,
    onStyleChange,
    push,
    activeViewId,
  });
  ctxRef.current = {
    api,
    theme,
    mode,
    style,
    onThemeChange,
    onModeChange,
    onStyleChange,
    push,
    activeViewId,
  };

  const notesCounter = React.useRef(1);

  React.useEffect(() => {
    const cleanups = [
      register({
        id: 'notes.add',
        title: 'Add Notes panel',
        shortcut: '+ Open Notes',
        run: () => {
          const c = ctxRef.current;
          if (!c.api) return;
          const id = `notes-${(notesCounter.current++).toString()}`;
          addDockPanel(
            c.api,
            { id, toolId: 'notes', title: 'Notes', params: { initialText: '' } },
            { tools: registry.tools },
          );
        },
      }),
      register({
        id: 'mode.toggle',
        title: 'Toggle dark / light mode',
        run: () => {
          const c = ctxRef.current;
          c.onModeChange(c.mode === 'dark' ? 'light' : 'dark');
        },
      }),
      register({
        id: 'style.next',
        title: 'Cycle visual style',
        run: () => {
          const c = ctxRef.current;
          const next = STYLES[(STYLES.indexOf(c.style) + 1) % STYLES.length];
          if (next) c.onStyleChange(next);
        },
      }),
      register({
        id: 'theme.next',
        title: 'Cycle theme',
        run: () => {
          const c = ctxRef.current;
          const next = THEMES[(THEMES.indexOf(c.theme) + 1) % THEMES.length];
          if (next) c.onThemeChange(next);
        },
      }),
      register({
        id: 'toast.demo',
        title: 'Push a demo toast',
        run: () => {
          ctxRef.current.push({
            title: 'Demo toast',
            description: 'Pushed from the command palette.',
          });
        },
      }),
      register({
        id: 'notes.format',
        title: 'Format note (requires Notes panel active)',
        // dockview's bridge sets activeViewId to the focused panel's id,
        // and our Notes panels are prefixed `notes-` (see notes.add above
        // and AddToolButton). `startsWith` lets the gate pass for any
        // Notes tab regardless of how it was added.
        when: () => ctxRef.current.activeViewId?.startsWith('notes') ?? false,
        run: () => {
          ctxRef.current.push({
            title: 'Format',
            description: 'Note formatted (placeholder).',
          });
        },
      }),
      register({
        id: 'inspector.refresh',
        title: 'Refresh inspector (requires Inspector panel active)',
        when: () => ctxRef.current.activeViewId?.startsWith('inspector') ?? false,
        run: () => {
          ctxRef.current.push({
            title: 'Inspector',
            description: 'Refreshed (placeholder).',
          });
        },
      }),
    ];
    return () => {
      for (const c of cleanups) c();
    };
  }, [register]);

  return null;
}
