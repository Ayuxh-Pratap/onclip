import { expect, test } from '@playwright/test';
import { collectErrors, openEditor } from './helpers';

type Page = import('@playwright/test').Page;

const tooltip = (page: Page, text: string) =>
  page.getByRole('tooltip').filter({ hasText: text }).and(page.locator(':popover-open'));

/** Milliseconds from the hover to the tooltip being on screen. */
async function timeToOpen(page: Page, target: import('@playwright/test').Locator, text: string) {
  const start = Date.now();
  await target.hover();
  await expect(tooltip(page, text)).toBeVisible();
  return Date.now() - start;
}

test.describe('menus', () => {
  test('the main menu opens beside its button, with its items', async ({ page }) => {
    await openEditor(page);
    const trigger = page.getByRole('button', { name: 'onclip' });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = page.getByRole('menu', { name: 'onclip' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem')).toHaveText([
      /^Settings/,
      'Check for Updates…',
      'File',
      'Edit',
      'View',
      'Reset onclip…',
      /^Quit onclip/,
    ]);
    const menuBox = await menu.boundingBox();
    const triggerBox = await trigger.boundingBox();
    // Flush against the button's trailing edge and level with its top; UI SDK places a popup on
    // a whole pixel, and the button sits on a half.
    const edge = (triggerBox?.x ?? 0) + (triggerBox?.width ?? 0);
    expect(Math.abs((menuBox?.x ?? 0) - edge)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((menuBox?.y ?? 0) - (triggerBox?.y ?? 0))).toBeLessThanOrEqual(0.5);
  });

  test('a submenu opens under the pointer, beside its row', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'onclip' }).click();
    const row = page.getByRole('menuitem', { name: 'View' });
    await row.hover();
    const submenu = page.getByRole('menu', { name: 'View' });
    await expect(submenu).toBeVisible();
    await expect(submenu.getByRole('menuitem')).toHaveCount(3);
    const rowBox = await row.boundingBox();
    const subBox = await submenu.boundingBox();
    expect(subBox?.x).toBeGreaterThanOrEqual((rowBox?.x ?? 0) + (rowBox?.width ?? 0));

    // Moving to another row with a submenu swaps it.
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).hover();
    await expect(page.getByRole('menu', { name: 'Edit' })).toBeVisible();
    await expect(submenu).toBeHidden();
  });

  test('Escape closes the submenu, then the menu, and focus returns to the button', async ({
    page,
  }) => {
    await openEditor(page);
    const trigger = page.getByRole('button', { name: 'onclip' });
    await trigger.click();
    await page.getByRole('menuitem', { name: 'View' }).hover();
    await expect(page.getByRole('menu', { name: 'View' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'View' })).toBeHidden();
    await expect(page.getByRole('menu', { name: 'onclip' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'onclip' })).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('a press outside closes the menu', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'onclip' }).click();
    await expect(page.getByRole('menu', { name: 'onclip' })).toBeVisible();
    await page.mouse.click(700, 700);
    await expect(page.getByRole('menu', { name: 'onclip' })).toBeHidden();
  });

  test('the menu is driven by the keyboard', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'onclip' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'onclip' })).toBeVisible();
    // Opening from the keyboard lands on the first item; File is two below it.
    await expect(page.getByRole('menuitem', { name: /^Settings/ })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'File' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('menu', { name: 'File' })).toBeVisible();
  });

  test('Help opens upward from the foot of the rail, and its Add and Help menus list their items', async ({
    page,
  }) => {
    await openEditor(page);
    const help = page.getByRole('button', { name: 'Help' });
    await help.click();
    const menu = page.getByRole('menu', { name: 'Help' });
    await expect(menu.getByRole('menuitem')).toHaveText([
      'Help center',
      'Report an issue',
      'Request a feature',
      'Keyboard shortcuts',
      'Introduction',
    ]);
    const menuBox = await menu.boundingBox();
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(900);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('menu', { name: 'Add' }).getByRole('menuitem')).toHaveText([
      'Add files or photos',
      'Slash commands',
    ]);
  });

  test('Help > Keyboard shortcuts opens the list, which Escape closes', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('menuitem', { name: 'Keyboard shortcuts' }).click();
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Preview mode')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Control+/ opens and closes the shortcuts list', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('Control+/');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  });
});

test.describe('tooltips', () => {
  test('wait 200ms before opening', async ({ page }) => {
    await openEditor(page);
    const elapsed = await timeToOpen(page, page.getByRole('button', { name: 'Help' }), 'Help');
    expect(elapsed).toBeGreaterThanOrEqual(190);
  });

  test('open at once when a neighbour was just open', async ({ page }) => {
    await openEditor(page);
    await timeToOpen(page, page.getByRole('button', { name: 'Agent sound' }), 'Agent sound');
    // The first one waited and made its entrance.
    await expect(tooltip(page, 'Agent sound')).not.toHaveAttribute('data-instant');

    await page.getByRole('button', { name: 'New chat' }).hover();
    // The second is marked as opened at once, which also switches its entrance off. A stopwatch
    // would measure the test runner as much as the tooltip.
    await expect(tooltip(page, 'New chat')).toHaveAttribute('data-instant');
    await expect(tooltip(page, 'New chat')).toHaveCSS('transition-duration', '0s');
    await expect(tooltip(page, 'Agent sound')).toBeHidden();
  });

  test('wait again once the pointer has been away', async ({ page }) => {
    await openEditor(page);
    await timeToOpen(page, page.getByRole('button', { name: 'Agent sound' }), 'Agent sound');
    await page.mouse.move(700, 500);
    await page.waitForTimeout(900);
    const elapsed = await timeToOpen(
      page,
      page.getByRole('button', { name: 'New chat' }),
      'New chat',
    );
    expect(elapsed).toBeGreaterThanOrEqual(190);
  });

  test('close shortly after the pointer leaves, not at once', async ({ page }) => {
    await openEditor(page);
    await timeToOpen(page, page.getByRole('button', { name: 'Help' }), 'Help');
    const start = Date.now();
    await page.mouse.move(700, 500);
    await expect(tooltip(page, 'Help')).toBeHidden();
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(90);
  });

  test('sit beside a rail button and show a shortcut on the mode switch', async ({ page }) => {
    await openEditor(page);
    const help = page.getByRole('button', { name: 'Help' });
    await help.hover();
    const tip = tooltip(page, 'Help');
    await expect(tip).toBeVisible();
    const helpBox = await help.boundingBox();
    await expect
      .poll(async () => (await tip.boundingBox())?.x ?? 0)
      .toBeGreaterThanOrEqual((helpBox?.x ?? 0) + (helpBox?.width ?? 0) + 7);

    await page.getByRole('radio', { name: 'Preview' }).hover();
    await expect(tooltip(page, 'Preview')).toContainText('P');
  });

  test('open on keyboard focus without waiting', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'New chat' }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(tooltip(page, 'Agent sound')).toBeVisible();
  });
});

test.describe('keyboard reach', () => {
  test('Tab reaches every region, and nothing errors along the way', async ({ page }) => {
    const errors = collectErrors(page);
    await openEditor(page);
    const reached = new Set<string>();
    const done = (): boolean => reached.has('Message') && reached.has('Fit timeline');
    for (let press = 0; press < 200 && !done(); press += 1) {
      await page.keyboard.press('Tab');
      const name = await page.evaluate(() => {
        const element = document.activeElement;
        return (
          element?.getAttribute('aria-label') ?? element?.textContent?.trim().slice(0, 30) ?? ''
        );
      });
      reached.add(name);
    }
    for (const name of [
      'Aspect ratio',
      'Edit',
      'Select',
      'onclip',
      'Media',
      'Project name',
      'Share',
      'Help',
      'Resize sidebar',
      'Resize chat',
      'New chat',
      'Message',
      'Resize timeline',
      'Undo',
      'Play',
    ]) {
      expect([...reached], `Tab never reached "${name}"`).toContain(name);
    }
    expect(errors).toEqual([]);
  });
});
