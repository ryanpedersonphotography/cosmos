import type * as React from 'react';
import { Panel, Shell, ShellRegionToggle, Toolbar } from 'shell-system';

/**
 * `/region-toggle` — Playwright smoke route for `ShellRegionToggle`.
 *
 * Mounts a real `<Shell>` with default sizes for every edge region, plus a
 * `ShellRegionToggle` for each of the 5 region keys. The spec drives each
 * toggle and asserts:
 *   - `aria-pressed` flips on click,
 *   - the corresponding `data-region=<region>` `<aside>`/`<header>`/`<footer>`
 *     disappears from the DOM when collapsed (Shell drops zero-sized regions),
 *   - the default chevron icon swap is visible (svg path changes).
 */
export function RegionToggleRoute(): React.ReactElement {
  return (
    <Shell
      defaultSizes={{ top: 32, left: 220, right: 260, bottom: 160, footer: 22 }}
      defaultCollapsed={{
        top: false,
        left: false,
        right: false,
        bottom: false,
        footer: false,
      }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>region-toggle</Toolbar.Label>
          <Toolbar.Spacer />
          <ShellRegionToggle region="left" label="Toggle left" data-testid="toggle-left" />
          <ShellRegionToggle region="right" label="Toggle right" data-testid="toggle-right" />
          <ShellRegionToggle region="bottom" label="Toggle bottom" data-testid="toggle-bottom" />
          <ShellRegionToggle region="footer" label="Toggle footer" data-testid="toggle-footer" />
        </Toolbar>
      </Shell.Top>

      <Shell.Left>
        <Panel>
          <Panel.Header
            title="Left"
            actions={<ShellRegionToggle region="top" label="Toggle top" data-testid="toggle-top" />}
          />
          <Panel.Body>
            <p>Left rail.</p>
          </Panel.Body>
        </Panel>
      </Shell.Left>

      <Shell.Center>
        <main data-testid="center">center</main>
      </Shell.Center>

      <Shell.Right>
        <Panel>
          <Panel.Header title="Right" />
          <Panel.Body>
            <p>Right rail.</p>
          </Panel.Body>
        </Panel>
      </Shell.Right>

      <Shell.Bottom>
        <Panel>
          <Panel.Header title="Bottom" />
          <Panel.Body>
            <p>Bottom rail.</p>
          </Panel.Body>
        </Panel>
      </Shell.Bottom>

      <Shell.Footer>
        <Toolbar>
          <Toolbar.Label>footer</Toolbar.Label>
        </Toolbar>
      </Shell.Footer>
    </Shell>
  );
}
