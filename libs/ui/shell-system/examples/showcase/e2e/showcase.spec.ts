import { expect, test, type Page } from '@playwright/test';

// Cmd vs Control: shell-system's keybinding parser resolves the `Cmd` token
// to `metaKey` on macOS and `ctrlKey` elsewhere. The Playwright test must
// press the matching modifier or the keydown never matches.
const cmd = process.platform === 'darwin' ? 'Meta' : 'Control';

// Storage cleanup — `useLocalStorageLayout` persists across reloads under a
// stable key. Each test that relies on a clean slate clears it first.
async function clearStorage(page: Page) {
  await page.addInitScript(() => {
    try {
      window.localStorage.clear();
    } catch {
      /* ignore */
    }
  });
}

test.describe('showcase smoke', () => {
  test('boots with no console errors and applies all three appearance axes', async ({ page }) => {
    await clearStorage(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/');
    const shell = page.locator('.shell').first();
    await expect(shell).toBeVisible();
    await expect(shell).toHaveClass(/shell-theme-default/);
    await expect(shell).toHaveClass(/shell-mode-dark/);
    await expect(shell).toHaveClass(/shell-style-voyager/);
    expect(errors).toEqual([]);
  });

  test('Welcome tool renders inside the DockSurface on first paint', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Welcome to the shell-system showcase/i }),
    ).toBeVisible();
  });

  test('"Add tool" opens AddToolMenu and adding Notes creates a visible tab', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const addBtn = page.getByRole('button', { name: 'Add tool' });
    await expect(addBtn).toBeEnabled();
    await addBtn.click();
    // The menu surfaces tools by group. Click the first "Blank note" config under Notes.
    await page.getByRole('button', { name: 'Blank note' }).click();
    // The new panel mounts as a textarea (the Notes tool's placeholder).
    await expect(page.getByPlaceholder('Type notes…')).toBeVisible();
  });

  test('Confirm-delete trigger opens a dialog; Cancel dismisses it', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Delete…' }).click();
    const dialog = page.getByRole('dialog', { name: 'Confirm delete' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('Notify pushes a toast through the Toaster outlet', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Notify' }).click();
    await expect(page.getByText('Saved').first()).toBeVisible();
    await expect(page.getByText('Workspace state was persisted.').first()).toBeVisible();
  });

  test(`${cmd}+K opens the command palette`, async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    await page.locator('.shell').first().click();
    await page.keyboard.press(`${cmd}+k`);
    const palette = page.getByRole('dialog', { name: 'Command palette' });
    await expect(palette).toBeVisible();
    await expect(palette.getByPlaceholder(/Search commands/i)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
  });

  test('Appearance switcher flips shell-mode-dark to shell-mode-light', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const shell = page.locator('.shell').first();
    await expect(shell).toHaveClass(/shell-mode-dark/);
    await page.getByRole('button', { name: 'Set mode light' }).click();
    await expect(shell).toHaveClass(/shell-mode-light/);
  });

  test('Inspector refresh action surfaces a tooltip on focus', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const refresh = page.getByRole('button', { name: 'Refresh inspector' });
    await expect(refresh).toBeVisible();
    await refresh.focus();
    await expect(page.getByRole('tooltip', { name: 'Refresh inspector' })).toBeVisible();
  });
});
