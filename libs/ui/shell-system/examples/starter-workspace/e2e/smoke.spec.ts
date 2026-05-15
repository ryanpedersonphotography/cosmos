import { test, expect } from '@playwright/test';

test.describe('starter-workspace smoke', () => {
  test('boots and renders the Shell root', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell').first()).toBeVisible();
  });

  test('default appearance: theme + mode + style co-present on the Shell root', async ({
    page,
  }) => {
    await page.goto('/');
    const shell = page.locator('.shell').first();
    await expect(shell).toHaveClass(/shell-theme-default/);
    await expect(shell).toHaveClass(/shell-mode-dark/);
    await expect(shell).toHaveClass(/shell-style-voyager/);
  });

  test('Welcome tool renders inside the DockSurface', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('welcome-tool')).toBeVisible();
  });

  test('"+ Open Notes" adds a Notes panel via addDockPanel', async ({ page }) => {
    await page.goto('/');
    // Wait for DockSurface ready — the button enables once `api` is set.
    const openNotes = page.getByRole('button', { name: '+ Open Notes' });
    await expect(openNotes).toBeEnabled();
    await openNotes.click();
    await expect(page.getByTestId('notes-tool')).toBeVisible();
  });

  test('mode toggle flips shell-mode-dark to shell-mode-light on the Shell root', async ({
    page,
  }) => {
    await page.goto('/');
    const shell = page.locator('.shell').first();
    await expect(shell).toHaveClass(/shell-mode-dark/);
    await page.getByTestId('mode-toggle').click();
    await expect(shell).toHaveClass(/shell-mode-light/);
  });
});
