import type * as React from 'react';
import { Tooltip, useTooltip } from 'shell-system';

/**
 * `/tooltip` — Playwright smoke route for `useTooltip` + `<Tooltip>`.
 *
 * Mounts a hover + focus scenario:
 *   - Trigger button with a tooltip wrapper that exercises `getTriggerProps`.
 *   - The tooltip outlet renders inline (no portal).
 *
 * The spec asserts:
 *   - `role='tooltip'` on the outlet;
 *   - hover opens after the show-delay; mouseleave closes after the hide-delay;
 *   - focus opens immediately (no delay);
 *   - `aria-describedby` on the trigger matches the tooltip id;
 *   - Escape dismisses an open tooltip (A18 chosen semantics);
 *   - real-browser positioning math — tooltip lands roughly above the
 *     trigger when `placement='top'`;
 *   - `getComputedStyle().transitionDuration` resolves `var(--shell-dur-fast)`
 *     to its concrete browser value (jsdom can't do this — hence the
 *     Playwright proof).
 */
export function TooltipRoute(): React.ReactElement {
  return (
    <main
      style={{
        padding: 80,
        fontFamily: 'system-ui, sans-serif',
        minHeight: '100vh',
      }}
      // Apply theme+mode+style so the tooltip-* + motion tokens resolve
      // to concrete values for the Playwright computed-style assertion.
      className="shell-theme-default shell-mode-dark shell-style-voyager"
    >
      <h1>useTooltip smoke</h1>
      <TooltipDriver />
    </main>
  );
}

function TooltipDriver(): React.ReactElement {
  // Short delays so the Playwright spec doesn't have to sit on long
  // timeouts; production defaults (400/100) come from the tokens.
  const tooltip = useTooltip({ placement: 'top', showDelayMs: 100, hideDelayMs: 50 });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <button data-testid="tooltip-trigger" type="button" {...tooltip.getTriggerProps()}>
        hover or focus me
      </button>
      <p data-testid="tooltip-open-state">open={String(tooltip.open)}</p>
      <Tooltip {...tooltip.getTooltipProps()}>Helpful description.</Tooltip>
    </div>
  );
}
