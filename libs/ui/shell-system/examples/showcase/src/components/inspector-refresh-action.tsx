import { PanelAction, Refresh, Tooltip, useTooltip } from 'shell-system';

/**
 * A `<PanelAction>` icon-only button with a tooltip on hover/focus.
 * Demonstrates `useTooltip().getTriggerProps()` spread onto the action
 * and the outlet `<Tooltip>` rendered alongside.
 */
export function InspectorRefreshAction() {
  const tip = useTooltip({ placement: 'bottom' });
  return (
    <>
      <PanelAction aria-label="Refresh inspector" {...tip.getTriggerProps()}>
        <Refresh />
      </PanelAction>
      <Tooltip {...tip.getTooltipProps()}>Refresh inspector</Tooltip>
    </>
  );
}
