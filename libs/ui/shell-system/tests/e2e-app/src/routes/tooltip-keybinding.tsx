import * as React from 'react';
import {
  CommandContributor,
  CommandRegistryProvider,
  Tooltip,
  useKeybinding,
  useTooltip,
} from 'shell-system';

/**
 * `/tooltip-keybinding` — Playwright proof of the documented invariant
 * that Tooltip's window-level Escape listener does NOT consume the event,
 * so a sibling `useKeybinding({ key: 'Escape', ... })` registration still
 * dispatches its command when Escape is pressed while a tooltip is open.
 *
 * See `src/tooltip/use-tooltip.ts` JSDoc on the Escape handler for the
 * source-of-truth claim this spec proves.
 */
export function TooltipKeybindingRoute(): React.ReactElement {
  return (
    <main
      style={{
        padding: 80,
        fontFamily: 'system-ui, sans-serif',
        minHeight: '100vh',
      }}
      className="shell-theme-default shell-mode-dark shell-style-voyager"
    >
      <h1>Tooltip + useKeybinding(Escape) interaction</h1>
      <CommandRegistryProvider>
        <Driver />
      </CommandRegistryProvider>
    </main>
  );
}

function Driver(): React.ReactElement {
  const [escCount, setEscCount] = React.useState(0);
  const command = React.useMemo(
    () => ({
      id: 'observe.esc',
      title: 'observe esc',
      run: () => {
        setEscCount((n) => n + 1);
      },
    }),
    [],
  );
  useKeybinding({ key: 'Escape', command: 'observe.esc' });
  const tooltip = useTooltip({ placement: 'top', showDelayMs: 100, hideDelayMs: 50 });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <CommandContributor command={command} />
      <button data-testid="tk-trigger" type="button" {...tooltip.getTriggerProps()}>
        hover or focus me
      </button>
      <p data-testid="tk-open-state">open={String(tooltip.open)}</p>
      <p data-testid="tk-esc-count">esc-count={escCount}</p>
      <Tooltip {...tooltip.getTooltipProps()}>Helpful description.</Tooltip>
    </div>
  );
}
