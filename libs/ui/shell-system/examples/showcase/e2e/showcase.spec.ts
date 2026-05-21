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

  test('"Refresh Welcome" replaceDockPanel updates the Welcome panel body', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const before = page.getByRole('heading', { name: /Welcome to the shell-system showcase/i });
    await expect(before).toBeVisible();
    await page.getByRole('button', { name: 'Refresh Welcome panel' }).click();
    // The replacement panel's greeting carries a `refreshed at` timestamp.
    await expect(page.getByRole('heading', { name: /Welcome — refreshed at/i })).toBeVisible();
  });

  test('right-click on the right-rail Panel opens the Inspector context menu', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    // The right-rail Panel hosts the Inspector tool's contextMenu via
    // <Panel.ContextMenu registry={…} toolId="inspector" panelId="rail-inspector">.
    // The default chrome renders a `menu` role with the configured items.
    const rightRail = page.locator('.shell-region-right .shell-panel').first();
    await expect(rightRail).toBeVisible();
    await rightRail.click({ button: 'right' });
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Reload selection' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Copy selected node id' })).toBeVisible();
  });

  test('MountPolicyDemo renders all three Reveal mount policies', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const bottom = page.locator('.shell-region-bottom');
    await expect(bottom).toBeVisible();
    // Three trigger buttons, one per policy, each labeled with its policy code.
    await expect(bottom.getByRole('button', { name: /mountPolicy="lazy"/ })).toBeVisible();
    await expect(bottom.getByRole('button', { name: /mountPolicy="always"/ })).toBeVisible();
    await expect(bottom.getByRole('button', { name: /mountPolicy="unmount"/ })).toBeVisible();
    // "Always" policy mounts its body immediately even before any click;
    // the body text is rendered (but hidden) so the locator finds it.
    await expect(page.getByText(/always body mounted at/i)).toHaveCount(1);
  });

  test('Shell focus mode toggle (useMode + Shell modes) collapses the rails', async ({ page }) => {
    await clearStorage(page);
    await page.goto('/');
    const footer = page.locator('.shell-region-footer');
    await expect(footer).toContainText('shell mode: normal');
    // Open palette and run the focus toggle command.
    await page.locator('.shell').first().click();
    await page.keyboard.press(`${cmd}+k`);
    await page.getByRole('button', { name: 'Toggle Shell focus mode' }).click();
    await expect(footer).toContainText('shell mode: focus');
  });

  test('useVersionedStorage migrates a legacy v1 snapshot to v2 on reload', async ({ page }) => {
    // Pre-seed a v1 envelope BEFORE the app boots. The v1 payload has
    // theme+mode only; the migrator must add `style: 'voyager'` and the
    // appearance className must reflect the migrated v2 shape.
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'showcase.appearance',
        JSON.stringify({ version: 1, data: { theme: 'ocean', mode: 'light' } }),
      );
    });
    await page.goto('/');
    const shell = page.locator('.shell').first();
    await expect(shell).toHaveClass(/shell-theme-ocean/);
    await expect(shell).toHaveClass(/shell-mode-light/);
    await expect(shell).toHaveClass(/shell-style-voyager/);
  });
});
