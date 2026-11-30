import { expect, test, type Page } from '@playwright/test';
import { openEditor, timeline, tools } from './helpers';

/** The outline painted on whatever has focus. */
const focusOutline = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const style = getComputedStyle(document.activeElement ?? document.body);
    return style.outlineStyle === 'none'
      ? 'none'
      : `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
  });

const RING = 'solid 2px rgb(0, 222, 186)';

test.describe('focus ring', () => {
  test('a control reached with Tab shows the ring', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'New chat' }).focus();
    await page.keyboard.press('Shift+Tab');
    expect(await focusOutline(page)).toBe(RING);
  });

  test('a clicked button shows no ring, and none appears when a key is pressed after', async ({
    page,
  }) => {
    await openEditor(page);
    const files = page.getByRole('button', { name: 'Media', exact: true });
    await files.click();
    await expect(files).toBeFocused();
    expect(await focusOutline(page)).toBe('none');
    // A shortcut, then Space: neither is keyboard navigation.
    await page.keyboard.press('h');
    await page.keyboard.press('Space');
    await expect(files).toBeFocused();
    expect(await focusOutline(page)).toBe('none');
  });

  test('the ring comes back when the arrow keys move focus, and goes on the next click', async ({
    page,
  }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Overlays', exact: true })).toBeFocused();
    expect(await focusOutline(page)).toBe(RING);
    await page.getByRole('button', { name: 'Overlays', exact: true }).click();
    expect(await focusOutline(page)).toBe('none');
  });

  test('a tool chosen with the pointer gives focus to the timeline, with no ring on the tool', async ({
    page,
  }) => {
    await openEditor(page);
    const pan = tools(page).getByRole('button', { name: 'Pan' });
    await pan.click();
    await expect(pan).toHaveAttribute('aria-pressed', 'true');
    await expect(timeline(page)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(timeline(page)).toBeFocused();
    expect(await pan.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('none');
  });

  test('text fields never show the ring', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('Tab');
    const message = page.getByRole('textbox', { name: 'Message' });
    await message.focus();
    await page.keyboard.type('hi');
    expect(await focusOutline(page)).toBe('none');
  });
});
