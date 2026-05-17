import type * as React from 'react';
import { useDisclosure } from 'shell-system';

/**
 * `/disclosure-hook` — minimal Playwright smoke route for `useDisclosure`.
 *
 * Phase 1.1 added the hook but did NOT author an e2e route. Phase 1.2 picks
 * it up because by this point a renderable consumer (`Reveal`) exists; the
 * Playwright spec `disclosure-hook.spec.ts` drives the trigger and asserts
 * that `aria-expanded` flips and the content's `hidden` attribute tracks
 * the state.
 *
 * This route deliberately renders the content with the `useDisclosure`
 * primitive directly (no `Reveal`) — the goal is to prove the hook's
 * a11y-prop bundling is correct end-to-end in a real browser, independent
 * of any mount-policy wrapper.
 */
export function DisclosureHookRoute(): React.ReactElement {
  const { open, getTriggerProps, getContentProps } = useDisclosure();
  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>useDisclosure smoke</h1>
      <button data-testid="trigger" {...getTriggerProps()}>
        {open ? 'Hide' : 'Show'}
      </button>
      <div data-testid="content" {...getContentProps()}>
        <p>Disclosed content body.</p>
      </div>
    </main>
  );
}
