import { test, expect, type Page } from '@playwright/test';

/**
 * Phase 5b — empty-panel placeholder + `replaceDockPanel` demonstration in
 * story-workspace.
 *
 * Proves the placeholder pattern works end-to-end through EXISTING seams:
 *   - Phase 1 — the empty-panel tool's `ToolDescriptor.contextMenu` exposes a
 *     "Choose tool…" action.
 *   - Phase 3 — picking a tool in the chooser calls `replaceDockPanel(api,
 *     panelId, …)` so the swapped-in tool inherits the same dockview slot
 *     and tab position.
 *   - The chooser dialog hosts the built-in `<AddToolMenu>` primitive.
 *
 * NO shell-system code changes ship in Phase 5b — this is a consumer-side
 * pattern that proves the existing primitive surface is sufficient.
 */

async function bootDraft(page: Page) {
  // Clear persisted layout for determinism — the default mode is `draft`,
  // which wires one empty-panel tab alongside the editor.
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
  await page.goto('/empty-panel');
  await expect(page.getByTestId('empty-panel')).toBeVisible();
}

test.describe('Phase 5b — empty-panel placeholder', () => {
  test('renders the placeholder with right-click hint', async ({ page }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');
    await expect(placeholder).toBeVisible();
    await expect(placeholder.getByText('Empty panel')).toBeVisible();
    await expect(placeholder.getByText('Right-click to configure')).toBeVisible();
    // Token cascade: the placeholder's inner card must have a real background
    // color (not transparent) — proves the Shell appearance cascade
    // resolves the tokens through the dockview group subtree.
    const inner = placeholder.locator('.story-empty-panel-inner');
    const bg = await inner.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('');
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(bg).not.toBe('transparent');
  });

  test('right-click opens the "Choose tool…" inline menu', async ({ page }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');
    await placeholder.click({ button: 'right' });

    const menu = page.getByTestId('empty-panel-menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Choose tool…' })).toBeVisible();
  });

  test('Escape dismisses the inline menu without opening the chooser', async ({ page }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');
    await placeholder.click({ button: 'right' });

    const menu = page.getByTestId('empty-panel-menu');
    await expect(menu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByTestId('empty-panel-chooser')).toHaveCount(0);
  });

  test('"Choose tool…" → pick Outline → panel becomes Outline and keeps tab position', async ({
    page,
  }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');

    // Record the visual tab position of the placeholder so we can assert
    // it survives the replaceDockPanel swap. dockview renders tabs with the
    // .dv-default-tab class; we capture the bounding-box left edge of the
    // tab whose data-testid="empty-panel" panel is parented under it. The
    // simpler proof: capture the order of tab labels before/after.
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    const labelsBefore = await tabs.allTextContents();
    const placeholderIndexBefore = labelsBefore.findIndex((t) => /Empty/.test(t));
    expect(placeholderIndexBefore).toBeGreaterThanOrEqual(0);

    await placeholder.click({ button: 'right' });
    const inlineMenu = page.getByTestId('empty-panel-menu');
    await expect(inlineMenu).toBeVisible();
    await inlineMenu.getByRole('menuitem', { name: 'Choose tool…' }).click();

    const chooser = page.getByTestId('empty-panel-chooser');
    await expect(chooser).toBeVisible();
    // AddToolMenu renders one button per tool. Pick Outline.
    await chooser.getByRole('button', { name: /^Outline/ }).click();

    // Chooser dismisses.
    await expect(chooser).toBeHidden();

    // The placeholder is gone — its slot now hosts the Outline tool. We
    // assert by the Outline's own DOM marker (the outline-list ordered
    // list rendered by OutlineList).
    await expect(page.getByTestId('empty-panel')).toHaveCount(0);
    await expect(page.locator('.outline-list').first()).toBeVisible();

    // Tab position preserved: the tab that previously read "Empty" is now
    // at the same index but renders the Outline title (or the panel id
    // when no title was supplied — the chooser passes the spec's title).
    const labelsAfter = await tabs.allTextContents();
    expect(labelsAfter.length).toBe(labelsBefore.length);
    // The slot at placeholderIndexBefore is no longer "Empty".
    expect(labelsAfter[placeholderIndexBefore]).not.toMatch(/^Empty$/);
    // And the editor tab at its original index is unchanged.
    const editorIndexBefore = labelsBefore.findIndex((t) => /Draft/.test(t));
    if (editorIndexBefore >= 0) {
      expect(labelsAfter[editorIndexBefore]).toBe(labelsBefore[editorIndexBefore]);
    }
  });

  test('chooser Close button dismisses without replacing the panel', async ({ page }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');
    await placeholder.click({ button: 'right' });
    await page
      .getByTestId('empty-panel-menu')
      .getByRole('menuitem', { name: 'Choose tool…' })
      .click();

    const chooser = page.getByTestId('empty-panel-chooser');
    await expect(chooser).toBeVisible();
    await chooser.getByRole('button', { name: 'Close chooser' }).click();
    await expect(chooser).toBeHidden();

    // Placeholder still there.
    await expect(page.getByTestId('empty-panel')).toBeVisible();
  });

  test('chooser does NOT list the empty-panel itself as a pickable tool', async ({ page }) => {
    await bootDraft(page);
    const placeholder = page.getByTestId('empty-panel');
    await placeholder.click({ button: 'right' });
    await page
      .getByTestId('empty-panel-menu')
      .getByRole('menuitem', { name: 'Choose tool…' })
      .click();

    const chooser = page.getByTestId('empty-panel-chooser');
    await expect(chooser).toBeVisible();
    // The empty-panel placeholder is intentionally excluded from the
    // chooser registry so users can't pick "empty-panel" to replace
    // "empty-panel" (a non-action).
    await expect(chooser.getByRole('button', { name: /^Empty panel/ })).toHaveCount(0);
    // Real tools are listed — at minimum Editor and Outline.
    await expect(chooser.getByRole('button', { name: /^Outline/ })).toBeVisible();
  });
});
