import { test, expect } from '@playwright/test';

/**
 * Proves the documented invariant from `src/tooltip/use-tooltip.ts`: the
 * tooltip's window-level Escape listener does NOT preventDefault, so a
 * sibling `useKeybinding({ key: 'Escape', ... })` still dispatches its
 * command when Escape is pressed while a tooltip is open.
 *
 * Mounts on `/tooltip-keybinding`. Both behaviors must observe in the
 * same Escape press: tooltip closes AND the counter increments.
 */

test.describe('Tooltip + useKeybinding(Escape) interaction', () => {
  test('Escape closes the tooltip AND fires the sibling keybinding', async ({ page }) => {
    await page.goto('/tooltip-keybinding');
    const trigger = page.getByTestId('tk-trigger');
    await trigger.focus();
    await expect(page.getByTestId('tk-open-state')).toHaveText('open=true');
    await expect(page.getByTestId('tk-esc-count')).toHaveText('esc-count=0');
    await page.keyboard.press('Escape');
    // Tooltip's own Escape handler closes it.
    await expect(page.getByTestId('tk-open-state')).toHaveText('open=false');
    // AND the consumer's useKeybinding still received the event because
    // the tooltip's handler did not preventDefault.
    await expect(page.getByTestId('tk-esc-count')).toHaveText('esc-count=1');
  });

  test('Escape with no tooltip open still fires the keybinding', async ({ page }) => {
    await page.goto('/tooltip-keybinding');
    await expect(page.getByTestId('tk-open-state')).toHaveText('open=false');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('tk-esc-count')).toHaveText('esc-count=1');
  });
});
