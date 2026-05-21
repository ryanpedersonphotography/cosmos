import { test, expect, type Page } from '@playwright/test';

/**
 * Phase 5c — story switcher + per-story `useVersionedStorage` persistence.
 *
 * Proves:
 *   1. The toolbar exposes one button per story in the `STORIES` registry.
 *   2. Clicking a story switches the dock to that story's stored layout
 *      (or the fresh `initialLayout` when none exists yet).
 *   3. Reorganizing the dock writes back under `story.${id}.layout` in
 *      the v2 envelope shape.
 *   4. A pre-seeded v1 payload migrates up to v2 on read — the migrator
 *      from `use-story-layout.ts` is exercised end-to-end without a unit
 *      test mock.
 *
 * The persistence key naming and envelope shape are documented inline in
 * `use-story-layout.ts`; the e2e treats them as the contract.
 */

const KEY = (id: string) => `story.${id}.layout`;

async function bootClean(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
  await page.goto('/story-persistence');
  await expect(page.locator('.shell').first()).toBeVisible();
}

test.describe('Phase 5c — story switcher persistence', () => {
  test('switcher renders one button per story', async ({ page }) => {
    await bootClean(page);
    await expect(page.getByTestId('story-switcher')).toBeVisible();
    for (const id of ['lab-notebook', 'gilded-cage', 'undelivered']) {
      await expect(page.getByTestId(`story-switcher-${id}`)).toBeVisible();
    }
  });

  test('clicking a story updates the active story id everywhere', async ({ page }) => {
    await bootClean(page);
    await page.getByTestId('story-switcher-gilded-cage').click();
    // Status bar reflects the new active story (scoped to the status
    // bar role so we don't collide with the editor footer's matching
    // text).
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
    // The active toolbar button reflects the selection. Toolbar.Item
    // uses `data-active="true"` rather than `aria-pressed` (see
    // src/toolbar/toolbar.tsx).
    await expect(page.getByTestId('story-switcher-gilded-cage')).toHaveAttribute(
      'data-active',
      'true',
    );
  });

  test('switching back to a story restores its saved dock layout', async ({ page }) => {
    await bootClean(page);

    // Pre-seed lab-notebook with a v2 envelope that places the editor in
    // a single-group layout — proves the controlled `layout` prop is
    // adopted on switcher selection. The layout shape mirrors
    // dockview-core's `toJSON()` snapshot for an editor-only group.
    const editorPanelId = 'editor-lab-notebook';
    await page.addInitScript(
      ({ key, panelId }) => {
        const snapshot = {
          grid: {
            root: {
              type: 'branch',
              data: [
                {
                  type: 'leaf',
                  data: { views: [panelId], activeView: panelId, id: 'g1' },
                  size: 1000,
                },
              ],
            },
            width: 1000,
            height: 600,
            orientation: 'HORIZONTAL',
          },
          panels: {
            [panelId]: {
              id: panelId,
              contentComponent: 'editor',
              title: 'Draft',
              params: { storyId: 'lab-notebook' },
            },
          },
          activeGroup: 'g1',
        };
        window.localStorage.setItem(
          key,
          JSON.stringify({
            version: 2,
            data: { layout: snapshot, metadata: { createdAt: '2026-05-01T00:00:00.000Z' } },
          }),
        );
      },
      { key: KEY('lab-notebook'), panelId: editorPanelId },
    );

    await page.goto('/story-persistence');
    // Switch away and back to force re-read.
    await page.getByTestId('story-switcher-gilded-cage').click();
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();

    await page.getByTestId('story-switcher-lab-notebook').click();
    await expect(page.getByLabel('Status').getByText('story: lab-notebook')).toBeVisible();

    // The dock now hosts exactly one editor tab — the placeholder slot
    // from the default `makeDockLayout('draft', 'lab-notebook')` was
    // ignored because the controlled `layout` prop won.
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    await expect(tabs).toHaveCount(1);
    await expect(tabs.first()).toContainText('Draft');
  });

  test('reorganizing the dock writes a v2 envelope under each story key', async ({ page }) => {
    await bootClean(page);

    // dockview only emits `onDidLayoutChange` in response to real layout
    // deltas (drag, addPanel-after-ready, replaceDockPanel) — its
    // initial settle from `initialLayout` does NOT round-trip back
    // through the listener (the listener attaches after setApi, by
    // which point addPanel calls have already happened). We use the
    // Phase 5b chooser flow to drive a real layout mutation: open the
    // empty-panel chooser and pick a tool, which calls
    // `replaceDockPanel` and fires the listener.
    const placeholder = page.getByTestId('empty-panel');
    await expect(placeholder).toBeVisible();
    await placeholder.click({ button: 'right' });
    await page
      .getByTestId('empty-panel-menu')
      .getByRole('menuitem', { name: 'Choose tool…' })
      .click();
    const chooser = page.getByTestId('empty-panel-chooser');
    await expect(chooser).toBeVisible();
    await chooser.getByRole('button', { name: /^Outline/ }).click();
    await expect(chooser).toBeHidden();

    await expect
      .poll(
        async () => page.evaluate((key) => window.localStorage.getItem(key), KEY('lab-notebook')),
        { timeout: 5000 },
      )
      .not.toBeNull();

    const raw = await page.evaluate((key) => window.localStorage.getItem(key), KEY('lab-notebook'));
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.version).toBe(2);
    expect(parsed.data).toBeTruthy();
    expect(parsed.data.layout).toBeTruthy();
    // The new metadata.createdAt field is the v2-only addition — proves
    // the writer is producing the current shape, not v1.
    expect(typeof parsed.data.metadata?.createdAt).toBe('string');
    expect(parsed.data.metadata.createdAt.length).toBeGreaterThan(0);
  });

  test('v1 → v2 migration: a v1 payload migrates up on first read', async ({ page }) => {
    // Pre-seed a v1 envelope. v1 stored the bare SerializedDockLayout
    // under `data`; v2 wraps it in `{ layout, metadata }`. The migrator
    // in `use-story-layout.ts` is the unit under test.
    await page.addInitScript(
      ({ key }) => {
        const v1Snapshot = {
          grid: {
            root: {
              type: 'branch',
              data: [
                {
                  type: 'leaf',
                  data: {
                    views: ['editor-undelivered'],
                    activeView: 'editor-undelivered',
                    id: 'g1',
                  },
                  size: 1000,
                },
              ],
            },
            width: 1000,
            height: 600,
            orientation: 'HORIZONTAL',
          },
          panels: {
            'editor-undelivered': {
              id: 'editor-undelivered',
              contentComponent: 'editor',
              title: 'Draft',
              params: { storyId: 'undelivered' },
            },
          },
          activeGroup: 'g1',
        };
        // v1 envelope: `{ version: 1, data: <snapshot> }` — the v1
        // schema stored the bare `SerializedDockLayout` directly
        // under `data`, with no `metadata` wrapper. The migrator
        // in `use-story-layout.ts` lifts it into v2.
        window.localStorage.setItem(key, JSON.stringify({ version: 1, data: v1Snapshot }));
      },
      { key: KEY('undelivered') },
    );

    await page.goto('/story-persistence');
    await page.getByTestId('story-switcher-undelivered').click();
    await expect(page.getByLabel('Status').getByText('story: undelivered')).toBeVisible();

    // The dock rendered the v1-derived layout — exactly one editor tab,
    // which would otherwise be two if we'd fallen back to the default
    // draft mode layout (editor + empty-panel). That single tab proves
    // the migrator returned a usable v2 envelope and the controlled
    // `layout` prop adopted it.
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    await expect(tabs).toHaveCount(1);
    await expect(tabs.first()).toContainText('Draft');
  });
});
