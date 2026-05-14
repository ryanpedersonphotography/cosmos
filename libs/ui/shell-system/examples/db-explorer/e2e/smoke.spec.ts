import { test, expect } from '@playwright/test';

test.describe('db-explorer smoke', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('boots and renders the Shell + three mode buttons', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell').first()).toBeVisible();
    for (const label of ['◰ Browse', '⌘ Query', '⛁ Schema']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
  });

  test('Browse mode shows the TableViewer with users rows', async ({ page }) => {
    await page.goto('/');
    // Default mode = browse, default active table = users.
    await expect(page.getByText('user1@example.com')).toBeVisible();
    // Status bar reflects the active table.
    await expect(page.getByText('table: users')).toBeVisible();
  });

  test('Switching tables in the sidebar updates the viewer', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^orders/ }).click();
    await expect(page.getByText('table: orders')).toBeVisible();
  });

  test('Query mode shows Editor + ResultsGrid in Shell.Bottom; Run populates results', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '⌘ Query', exact: true }).click();
    // Editor visible in the dock.
    await expect(page.getByRole('textbox', { name: 'SQL query' })).toBeVisible();
    // Initial empty results in the bottom panel.
    await expect(page.getByText('Run a query to see results.')).toBeVisible();
    // Click Run.
    await page.getByRole('button', { name: '▶ Run' }).click();
    // ResultsGrid should now show at least one row from the users table.
    await expect(page.getByText(/row\(s\)/)).toBeVisible();
  });

  test('Schema mode opens the SchemaTree and a TableViewer center', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '⛁ Schema', exact: true }).click();
    // Schema sidebar visible.
    await expect(page.getByText('users', { exact: true }).first()).toBeVisible();
    // Status bar reflects the active mode.
    await expect(page.getByText('mode: schema')).toBeVisible();
  });
});
