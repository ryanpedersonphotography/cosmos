import type * as React from 'react';
import { Reveal, useDisclosure } from 'shell-system';
import type { RevealMountPolicy } from 'shell-system';

/**
 * `/reveal-mount-policy` — Playwright route exercising all 3 `Reveal`
 * `mountPolicy` values plus the reduced-motion contract.
 *
 * Each section pairs a `useDisclosure` instance with a `<Reveal>` so the
 * Playwright spec can:
 *   - click the trigger to flip `open`,
 *   - check whether the children are present (mount/unmount semantics),
 *   - read `getComputedStyle(...).transitionDuration` to confirm
 *     `var(--shell-dur-fast)` substitutes to a non-zero duration AND that
 *     `page.emulateMedia({ reducedMotion: 'reduce' })` collapses it to `0s`.
 */

interface SectionProps {
  policy: RevealMountPolicy;
  defaultOpen?: boolean;
}

function Section({ policy, defaultOpen = false }: SectionProps): React.ReactElement {
  const { open, getTriggerProps } = useDisclosure({ defaultOpen });
  return (
    <section
      data-testid={`section-${policy}`}
      style={{ marginBottom: 24, padding: 12, border: '1px solid #ccc' }}
    >
      <h2 style={{ margin: 0 }}>{`mountPolicy="${policy}"`}</h2>
      <button data-testid={`trigger-${policy}`} {...getTriggerProps()}>
        {open ? 'Hide' : 'Show'}
      </button>
      <Reveal open={open} mountPolicy={policy}>
        <div data-testid={`content-${policy}`}>Revealed body for {policy}.</div>
      </Reveal>
    </section>
  );
}

export function RevealMountPolicyRoute(): React.ReactElement {
  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Reveal — mountPolicy smoke</h1>
      <Section policy="lazy" />
      <Section policy="always" />
      <Section policy="unmount" />
    </main>
  );
}
