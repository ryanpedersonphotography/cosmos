import * as React from 'react';
import {
  CommandContributor,
  addDockPanel,
  useActiveView,
  useCommandRegistry,
  useMode,
  useToast,
  type CommandDescriptor,
  type DockviewApi,
} from 'shell-system';
import { registry } from './catalog';
import { STYLES, THEMES } from './components/appearance-switcher';
import type { AppearanceV2 } from './appearance-storage';
import { seedLegacyV1Snapshot } from './appearance-storage';

interface AppCommandsProps {
  api: DockviewApi | null;
  appearance: AppearanceV2;
  onAppearanceChange: (updater: AppearanceV2 | ((prev: AppearanceV2) => AppearanceV2)) => void;
  onActiveModeChange: (modeId: string) => void;
  onRefreshWelcome: () => void;
}

/**
 * Registers app-level commands inside the CommandRegistryProvider. The
 * registration set is fixed at mount; `run` / `when` thunks read the
 * latest props / context via refs so prop changes don't churn the
 * registry. `toast.demo` is split out as a declarative
 * `<CommandContributor>` to demonstrate the alternative pattern.
 */
export function AppCommands({
  api,
  appearance,
  onAppearanceChange,
  onActiveModeChange,
  onRefreshWelcome,
}: AppCommandsProps) {
  const { register } = useCommandRegistry();
  const { push } = useToast();
  const { activeViewId } = useActiveView();
  const { activeMode } = useMode();

  const ctxRef = React.useRef({
    api,
    appearance,
    onAppearanceChange,
    onActiveModeChange,
    onRefreshWelcome,
    push,
    activeViewId,
    activeMode,
  });
  ctxRef.current = {
    api,
    appearance,
    onAppearanceChange,
    onActiveModeChange,
    onRefreshWelcome,
    push,
    activeViewId,
    activeMode,
  };

  const notesCounter = React.useRef(1);

  // Declarative example: a single command authored as a stable
  // descriptor + CommandContributor. Memoized so identity matches
  // CommandContributor's stability contract.
  const toastDemoCommand = React.useMemo<CommandDescriptor>(
    () => ({
      id: 'toast.demo',
      title: 'Push a demo toast',
      run: () => {
        ctxRef.current.push({
          title: 'Demo toast',
          description: 'Pushed from a CommandContributor.',
        });
      },
    }),
    [],
  );

  React.useEffect(() => {
    const cleanups = [
      register({
        id: 'notes.add',
        title: 'Add Notes panel',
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
          c.onAppearanceChange((prev) => ({
            ...prev,
            mode: prev.mode === 'dark' ? 'light' : 'dark',
          }));
        },
      }),
      register({
        id: 'style.next',
        title: 'Cycle visual style',
        run: () => {
          const c = ctxRef.current;
          const next = STYLES[(STYLES.indexOf(c.appearance.style) + 1) % STYLES.length];
          if (next) c.onAppearanceChange((prev) => ({ ...prev, style: next }));
        },
      }),
      register({
        id: 'theme.next',
        title: 'Cycle theme',
        run: () => {
          const c = ctxRef.current;
          const next = THEMES[(THEMES.indexOf(c.appearance.theme) + 1) % THEMES.length];
          if (next) c.onAppearanceChange((prev) => ({ ...prev, theme: next }));
        },
      }),
      register({
        id: 'mode.focus.toggle',
        title: 'Toggle Shell focus mode',
        run: () => {
          const c = ctxRef.current;
          c.onActiveModeChange(c.activeMode === 'focus' ? 'normal' : 'focus');
        },
      }),
      register({
        id: 'panel.refreshWelcome',
        title: 'Refresh Welcome panel (replaceDockPanel)',
        run: () => {
          ctxRef.current.onRefreshWelcome();
        },
      }),
      register({
        id: 'palette.seedV1',
        title: 'Seed legacy v1 appearance snapshot + reload',
        run: () => {
          if (seedLegacyV1Snapshot({ theme: 'ocean', mode: 'light' })) {
            window.location.reload();
          }
        },
      }),
      register({
        id: 'notes.format',
        title: 'Format note (requires Notes panel active)',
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

  return <CommandContributor command={toastDemoCommand} />;
}
