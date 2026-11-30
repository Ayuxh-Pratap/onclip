import { expect, test } from '@playwright/test';
import { chat, dock, drag, frame, openEditor, sidebar, width } from './helpers';

const RAIL = 60;
const sidebarHandle = (page: import('@playwright/test').Page) =>
  page.getByRole('separator', { name: 'Resize sidebar' });
const chatHandle = (page: import('@playwright/test').Page) =>
  page.getByRole('separator', { name: 'Resize chat' });

test.describe('side panels', () => {
  test('open at their default widths', async ({ page }) => {
    await openEditor(page);
    expect(await width(sidebar(page))).toBe(RAIL + 259);
    expect(await width(chat(page))).toBe(307);
  });

  test('the left panel follows a drag on its handle', async ({ page }) => {
    await openEditor(page);
    await drag(page, sidebarHandle(page), 60, 0);
    expect(await width(sidebar(page))).toBeCloseTo(RAIL + 259 + 60, 0);
  });

  test('the left panel stops at 200 and at 480', async ({ page }) => {
    await openEditor(page);
    await drag(page, sidebarHandle(page), -300, 0);
    expect(await width(sidebar(page))).toBeCloseTo(RAIL + 200, 0);
    await drag(page, sidebarHandle(page), 600, 0);
    expect(await width(sidebar(page))).toBeCloseTo(RAIL + 480, 0);
  });

  test('the chat panel follows a drag and stops at 280', async ({ page }) => {
    await openEditor(page);
    await drag(page, chatHandle(page), -50, 0);
    expect(await width(chat(page))).toBeCloseTo(357, 0);
    await drag(page, chatHandle(page), 400, 0);
    expect(await width(chat(page))).toBeCloseTo(280, 0);
  });

  test('the chat panel cannot be dragged under the Edit/Preview switch', async ({ page }) => {
    await openEditor(page);
    // The switch and Export beside it: the panels stay clear of both.
    const box = await page.locator('[data-mode-switch]').boundingBox();
    const clearance = 1440 - ((box?.x ?? 0) + (box?.width ?? 0)) - 12;
    // The clearance, not the 800 limit, is what stops it at this window width.
    expect(clearance).toBeLessThan(800);

    await drag(page, chatHandle(page), -700, 0);
    const panel = await chat(page).boundingBox();
    expect(panel?.width).toBeCloseTo(clearance, 0);
    expect(panel?.x).toBeGreaterThanOrEqual((box?.x ?? 0) + (box?.width ?? 0) + 11);
  });

  test('the left panel cannot be dragged under the switch in a narrow window', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openEditor(page);
    // The switch and Export beside it: the panels stay clear of both.
    const box = await page.locator('[data-mode-switch]').boundingBox();
    const clearance = (box?.x ?? 0) - 12;
    expect(clearance - RAIL).toBeLessThan(480);

    await drag(page, sidebarHandle(page), 500, 0);
    const panel = await sidebar(page).boundingBox();
    expect(panel?.width).toBeCloseTo(clearance, 0);
  });

  test('the handle reports where the panel is and how far it can go', async ({ page }) => {
    await openEditor(page);
    const handle = sidebarHandle(page);
    await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    // UI SDK reports the handle's position as a whole percentage of the window: 1% is 14.4px,
    // so a value can be half of that away.
    const pixels = async (name: string) => (Number(await handle.getAttribute(name)) / 100) * 1440;
    expect(Math.abs((await pixels('aria-valuenow')) - (RAIL + 259))).toBeLessThanOrEqual(7.3);
    expect(Math.abs((await pixels('aria-valuemin')) - (RAIL + 200))).toBeLessThanOrEqual(7.3);
    expect(Math.abs((await pixels('aria-valuemax')) - (RAIL + 480))).toBeLessThanOrEqual(7.3);
  });

  test('the handle resizes from the keyboard', async ({ page }) => {
    await openEditor(page);
    await sidebarHandle(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => width(sidebar(page))).toBeGreaterThan(RAIL + 259);
    await page.keyboard.press('Home');
    await expect.poll(() => width(sidebar(page))).toBeCloseTo(RAIL + 200, 0);
  });

  test('keep their pixel widths when the window changes size', async ({ page }) => {
    await openEditor(page);
    await drag(page, sidebarHandle(page), 41, 0);
    const dragged = await width(sidebar(page));
    await page.setViewportSize({ width: 1800, height: 1000 });
    await expect.poll(() => width(sidebar(page))).toBe(dragged);
    await expect.poll(() => width(chat(page))).toBe(307);
  });

  test('the frame stays centred between the panels as they move', async ({ page }) => {
    await openEditor(page);
    const centreOf = async () => {
      const box = await frame(page).boundingBox();
      return (box?.x ?? 0) + (box?.width ?? 0) / 2;
    };
    expect(await centreOf()).toBeCloseTo((319 + (1440 - 307)) / 2, 0);
    await drag(page, sidebarHandle(page), 100, 0);
    await expect.poll(centreOf).toBeCloseTo((419 + (1440 - 307)) / 2, 0);
  });
});

test.describe('timeline dock', () => {
  const dockHandle = (page: import('@playwright/test').Page) =>
    page.getByRole('separator', { name: 'Resize timeline' });
  const height = async (locator: import('@playwright/test').Locator) =>
    (await locator.boundingBox())?.height ?? 0;

  test('opens 252px tall along the bottom, between the left panel and the chat', async ({
    page,
  }) => {
    await openEditor(page);
    const box = await dock(page).boundingBox();
    expect(box?.height).toBeCloseTo(252, 0);
    expect(box?.x).toBeCloseTo(RAIL + 259, 0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeCloseTo(1440 - 307, 0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(900, 0);
    // The rail, the left panel and the chat run the full height.
    const panel = await page.locator('[data-view]').boundingBox();
    expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeCloseTo(900, 0);
  });
  test('widens under the left panel, then under the chat too, and back', async ({ page }) => {
    await openEditor(page);
    const width = page.getByRole('button', { name: /^Timeline between the panels/ });
    await width.click();
    let box = await dock(page).boundingBox();
    expect(box?.x).toBeCloseTo(RAIL, 0);
    const panel = await page.locator('[data-view]').boundingBox();
    expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeCloseTo(box?.y ?? 0, 0);

    await page.getByRole('button', { name: /^Timeline under the left panel/ }).click();
    box = await dock(page).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeCloseTo(1440, 0);
    // The chat now stops where the timeline begins.
    const talk = await page.getByRole('textbox', { name: 'Message' }).boundingBox();
    expect((talk?.y ?? 0) + (talk?.height ?? 0)).toBeLessThanOrEqual(box?.y ?? 0);

    await page.getByRole('button', { name: /^Timeline full width/ }).click();
    box = await dock(page).boundingBox();
    expect(box?.x).toBeCloseTo(RAIL + 259, 0);
  });
  test('follows a drag on its top edge and stops at 160 and at 440', async ({ page }) => {
    await openEditor(page);
    await drag(page, dockHandle(page), 0, -60);
    expect(await height(dock(page))).toBeCloseTo(312, 0);
    await drag(page, dockHandle(page), 0, -400);
    expect(await height(dock(page))).toBeCloseTo(440, 0);
    await drag(page, dockHandle(page), 0, 600);
    expect(await height(dock(page))).toBeCloseTo(160, 0);
  });

  test('resizes from the keyboard', async ({ page }) => {
    await openEditor(page);
    await dockHandle(page).focus();
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => height(dock(page))).toBeGreaterThan(252);
  });

  test('keeps its pixel height when the window changes size', async ({ page }) => {
    await openEditor(page);
    await drag(page, dockHandle(page), 0, -40);
    const dragged = await height(dock(page));
    await page.setViewportSize({ width: 1440, height: 1100 });
    await expect.poll(() => height(dock(page))).toBeCloseTo(dragged, 0);
  });

  test('steps aside in Preview', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('radio', { name: 'Preview' }).click();
    await expect(dock(page)).toBeHidden();
    await page.getByRole('radio', { name: 'Edit' }).click();
    await expect(dock(page)).toBeVisible();
  });
});
