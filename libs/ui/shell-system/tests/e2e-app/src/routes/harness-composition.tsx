import { Shell, Panel, Toolbar } from 'shell-system';

// Default `/` route. Mounts all six Shell regions non-zero so the
// harness-composition smoke spec can assert six `.shell-region-*` classes
// + ≥ 4 `[role="separator"]`. Closes the coverage gap left by deleting
// `ide-demo/smoke.spec.ts` in Phase 1.3.
export function HarnessCompositionRoute() {
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 32, left: 200, right: 200, bottom: 160, footer: 22 }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>harness-composition</Toolbar.Label>
        </Toolbar>
      </Shell.Top>
      <Shell.Left>
        <Panel>
          <Panel.Header title="Left" />
          <Panel.Body>Left region.</Panel.Body>
        </Panel>
      </Shell.Left>
      <Shell.Center>
        <Panel>
          <Panel.Header title="Center" />
          <Panel.Body>Center region.</Panel.Body>
        </Panel>
      </Shell.Center>
      <Shell.Right>
        <Panel>
          <Panel.Header title="Right" />
          <Panel.Body>Right region.</Panel.Body>
        </Panel>
      </Shell.Right>
      <Shell.Bottom>
        <Panel>
          <Panel.Header title="Bottom" />
          <Panel.Body>Bottom region.</Panel.Body>
        </Panel>
      </Shell.Bottom>
      <Shell.Footer>
        <Toolbar>
          <Toolbar.Label>Footer</Toolbar.Label>
        </Toolbar>
      </Shell.Footer>
    </Shell>
  );
}
