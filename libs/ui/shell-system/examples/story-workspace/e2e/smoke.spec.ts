import { test, expect } from '@playwright/test';

test.describe('story-workspace smoke', () => {
  test.beforeEach(async ({ page }) => {
    // Reset persisted layout so a single test run is deterministic.
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('boots and renders the Shell + four mode buttons', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell').first()).toBeVisible();
    for (const label of ['✎ Draft', '☱ Outline', '✦ Brainstorm', '✓ Review']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
  });

  test('Brainstorm mode opens the MindMap attached to the active story', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '✦ Brainstorm', exact: true }).click();
    // The MindMap header advertises its attachment via plain text.
    await expect(page.getByText(/attached to story:/)).toBeVisible();
    await expect(page.getByText(/lab-notebook/).first()).toBeVisible();
  });

  test('Selecting a different story updates the active id everywhere', async ({ page }) => {
    await page.goto('/');
    // Click the second story in the sidebar. Scope to the story-list
    // panel so the Phase 5c toolbar story switcher (which also exposes
    // a Gilded Cage button) doesn't collide.
    await page
      .getByTestId('story-list-panel')
      .getByRole('button', { name: /Gilded Cage/ })
      .click();
    // Status bar reflects the new active story (scoped to the status bar
    // role so we don't collide with the editor footer's matching text).
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
  });

  test('Typing in the editor updates the live word count', async ({ page }) => {
    await page.goto('/');
    const textarea = page.getByRole('textbox', { name: 'Story body' });
    await textarea.fill('one two three four five');
    // The editor's own footer reflects the count.
    await expect(page.getByText('5 words')).toBeVisible();
  });
});
