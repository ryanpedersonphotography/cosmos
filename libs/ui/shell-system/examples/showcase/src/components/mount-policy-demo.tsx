import * as React from 'react';
import { ChevronDown, ChevronRight, Reveal, useDisclosure } from 'shell-system';
import type { RevealMountPolicy } from 'shell-system';

const POLICIES: readonly RevealMountPolicy[] = ['lazy', 'always', 'unmount'];

const POLICY_BLURBS: Record<RevealMountPolicy, string> = {
  lazy: 'Mounts on first open; stays mounted after.',
  always: 'Mounts immediately; toggles only `hidden`.',
  unmount: 'Mounts on open; unmounts on close.',
};

/**
 * Three small collapsibles, one per `RevealMountPolicy`. Each body
 * holds a `mountedAt` timestamp captured in the body's render — under
 * `unmount` the timestamp refreshes every open; under `lazy` and
 * `always` it stays fixed after the first mount.
 */
export function MountPolicyDemo() {
  return (
    <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem', flexWrap: 'wrap' }}>
      {POLICIES.map((policy) => (
        <PolicySection key={policy} policy={policy} />
      ))}
    </div>
  );
}

function PolicySection({ policy }: { policy: RevealMountPolicy }) {
  const disclosure = useDisclosure();
  const triggerProps = disclosure.getTriggerProps();
  const contentProps = disclosure.getContentProps();
  return (
    <section
      style={{
        flex: '1 1 12rem',
        minWidth: '12rem',
        border: '1px solid var(--shell-border-subtle, rgba(255,255,255,0.1))',
        borderRadius: 4,
        padding: '0.5rem',
      }}
    >
      <button
        {...triggerProps}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          width: '100%',
          background: 'transparent',
          color: 'inherit',
          border: 0,
          font: 'inherit',
          cursor: 'pointer',
          marginBottom: '0.25rem',
        }}
      >
        {disclosure.open ? <ChevronDown /> : <ChevronRight />}
        <code>{`mountPolicy="${policy}"`}</code>
      </button>
      <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.8em', opacity: 0.7 }}>
        {POLICY_BLURBS[policy]}
      </p>
      <Reveal open={disclosure.open} mountPolicy={policy} id={contentProps.id}>
        <PolicyBody policy={policy} />
      </Reveal>
    </section>
  );
}

function PolicyBody({ policy }: { policy: RevealMountPolicy }) {
  const mountedAt = React.useRef(new Date().toLocaleTimeString());
  return (
    <div
      style={{
        fontSize: '0.85em',
        background: 'var(--shell-bg-elevated, rgba(0,0,0,0.2))',
        padding: '0.4rem',
        borderRadius: 3,
      }}
    >
      <code>{policy}</code> body mounted at <code>{mountedAt.current}</code>
    </div>
  );
}
