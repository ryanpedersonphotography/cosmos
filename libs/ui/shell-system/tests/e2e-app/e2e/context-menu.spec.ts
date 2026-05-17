import { test, expect } from '@playwright/test';

interface RecordedToolAction {
  toolId: string;
  actionId: string;
  params?: unknown;
}

declare global {
  interface Window {
    __toolActions?: RecordedToolAction[];
  }
}

/**
 * Phase 5a — `<Panel.ContextMenu>` end-to-end demonstration in
 * story-workspace.
 *
 * Proves the Phase 1 (type seam) + Phase 2a (runtime trigger) + Phase 2b
 * (default renderer) primitives compose to deliver a working tool-aware
 * right-click menu without any new shell-system code in this phase.
 *
 * Each panel in App.tsx wires `<Panel.ContextMenu>` against its tool's
 * descriptor.contextMenu (declared in catalog.ts):
 *   - Outline (Shell.Right) — sync array of items + Sort-by submenu.
 *   - Characters (Shell.Bottom) — sync array of items.
 *   - Stories (Shell.Left) — ASYNC resolver (Promise → items). Exercises
 *     the Suspense-driven loading→ready transition through ONE
 *     <Panel.ContextMenu> boundary.
 *
 * The catalog's action `run` callbacks dispatch a
 * `story-workspace:tool-action` CustomEvent on `window`. The e2e installs
 * a listener via `page.addInitScript` so it can assert action invocation
 * without touching tool internals.
 */

// Runs in the page context (not the Node test process) — plain JS only.
// Records every story-workspace:tool-action CustomEvent into
// `window.__toolActions` so tests can assert action invocation.
const INIT_SCRIPT = `
  window.localStorage.clear();
  window.__toolActions = [];
  window.addEventListener('story-workspace:tool-action', (event) => {
    window.__toolActions.push(event.detail);
  });
`;

/**
 * The default `draft` mode collapses Shell.Right and Shell.Bottom, so
 * the Outline and Characters panels aren't in the DOM. The Review mode
 * opens all four regions — switch to it once per test so every panel's
 * `<Panel.ContextMenu>` is mounted.
 */
async function bootInReviewMode(page: import('@playwright/test').Page) {
  await page.goto('/context-menu-async');
  await page.getByRole('button', { name: '✓ Review', exact: true }).click();
}

test.describe('Panel.ContextMenu — story-workspace wiring', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(INIT_SCRIPT);
  });

  test('right-click on the Outline panel renders the sync menu', async ({ page }) => {
    await bootInReviewMode(page);
    const outlinePanel = page.getByTestId('outline-panel');
    await expect(outlinePanel).toBeVisible();

    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-status', 'ready');

    await expect(menu.getByRole('menuitem', { name: 'Add beat' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Mark all done' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: /Sort by/ })).toBeVisible();
  });

  test('right-click on the Characters panel renders the sync menu', async ({ page }) => {
    await bootInReviewMode(page);
    const charactersPanel = page.getByTestId('characters-panel');
    await expect(charactersPanel).toBeVisible();

    await charactersPanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-status', 'ready');

    await expect(menu.getByRole('menuitem', { name: 'Add character' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Import from outline' })).toBeVisible();
  });

  test('right-click on the Stories panel exercises the async resolver path', async ({ page }) => {
    // Stories panel is in Shell.Left which is open in `draft` (default) mode.
    await page.goto('/context-menu-async');
    const storyListPanel = page.getByTestId('story-list-panel');
    await expect(storyListPanel).toBeVisible();

    await storyListPanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    // The resolver is a Promise — runtime flips status to 'ready' once
    // it settles. We assert the eventual ready state rather than racing
    // the 80ms loading window (which Playwright would occasionally miss
    // on a fast machine).
    await expect(menu).toHaveAttribute('data-status', 'ready');

    await expect(menu.getByRole('menuitem', { name: 'New story' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: /Recent stories/ })).toBeVisible();
  });

  test('clicking an Outline action invokes the descriptor run callback', async ({ page }) => {
    await bootInReviewMode(page);
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    await menu.getByRole('menuitem', { name: 'Add beat' }).click();

    // Menu dismisses on action invocation.
    await expect(menu).toBeHidden();

    const recorded = await page.evaluate(() => window.__toolActions ?? []);
    expect(recorded).toEqual([
      expect.objectContaining({ toolId: 'outline', actionId: 'add-beat' }),
    ]);
  });

  test('clicking an async resolver submenu item invokes its run callback', async ({ page }) => {
    // Stories panel lives in Shell.Left which is open by default.
    await page.goto('/context-menu-async');
    const storyListPanel = page.getByTestId('story-list-panel');
    await storyListPanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-status', 'ready');

    // Open the Recent stories submenu via ArrowRight (matches the
    // keyboard contract the Phase 2b default renderer ships).
    const recentRow = menu.getByRole('menuitem', { name: /Recent stories/ });
    await expect(recentRow).toBeVisible();
    await page.keyboard.press('End');
    await expect(recentRow).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(recentRow).toHaveAttribute('aria-expanded', 'true');

    const submenu = page.locator('.shell-panel-context-menu-submenu');
    await expect(submenu).toBeVisible();

    await submenu.getByRole('menuitem', { name: 'The Lab Notebook' }).click();

    await expect(menu).toBeHidden();

    const recorded = await page.evaluate(() => window.__toolActions ?? []);
    expect(recorded).toEqual([
      expect.objectContaining({ toolId: 'story-list', actionId: 'open-lab-notebook' }),
    ]);
  });

  test('menu inherits the Shell theme cascade — token-driven background', async ({ page }) => {
    await bootInReviewMode(page);
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    // The menu renders inline under the Shell so the `.shell-theme-default`
    // / `.shell-mode-*` / `.shell-style-voyager` cascade resolves
    // `--shell-bg-2-color` to a real color (NOT transparent). A transparent
    // background would mean the cascade is broken (regression a body-portal
    // would cause).
    const bg = await menu.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('');
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(bg).not.toBe('transparent');
  });
});
