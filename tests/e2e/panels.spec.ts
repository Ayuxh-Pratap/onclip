import { expect, test } from '@playwright/test';
import { chat, drag, modeSwitch, openEditor, sidebar, toolbar, width } from './helpers';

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

  test('the chat panel cannot be dragged under the Design/Preview switch', async ({ page }) => {
    await openEditor(page);
    const box = await modeSwitch(page).boundingBox();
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
    const box = await modeSwitch(page).boundingBox();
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

  test('the toolbar stays centred between the panels as they move', async ({ page }) => {
    await openEditor(page);
    const centreOf = async () => {
      const box = await toolbar(page).boundingBox();
      return (box?.x ?? 0) + (box?.width ?? 0) / 2;
    };
    expect(await centreOf()).toBeCloseTo((319 + (1440 - 307)) / 2, 0);
    await drag(page, sidebarHandle(page), 100, 0);
    expect(await centreOf()).toBeCloseTo((419 + (1440 - 307)) / 2, 0);
  });
});

test.describe('Pages and Designs split', () => {
  const pages = (page: import('@playwright/test').Page) =>
    page.getByRole('region', { name: 'Pages' });
  const designs = (page: import('@playwright/test').Page) =>
    page.getByRole('region', { name: 'Designs' });
  const split = (page: import('@playwright/test').Page) =>
    page.getByRole('separator', { name: 'Resize pages and designs' });
  const height = async (locator: import('@playwright/test').Locator) =>
    (await locator.boundingBox())?.height ?? 0;

  test('Pages takes what its one row needs', async ({ page }) => {
    await openEditor(page);
    // Header 44, one row 31, foot padding 12.
    expect(await height(pages(page))).toBeCloseTo(87, 0);
  });

  test('a drag on the line sets the Pages height', async ({ page }) => {
    await openEditor(page);
    await drag(page, split(page), 0, 120);
    expect(await height(pages(page))).toBeCloseTo(207, 0);
  });

  test('neither section can be dragged under 72px', async ({ page }) => {
    await openEditor(page);
    await drag(page, split(page), 0, -200);
    expect(await height(pages(page))).toBeCloseTo(72, 0);
    await drag(page, split(page), 0, 900);
    expect(await height(designs(page))).toBeCloseTo(72, 0);
  });

  test('a dragged height is kept when the window changes size', async ({ page }) => {
    await openEditor(page);
    await drag(page, split(page), 0, 120);
    const dragged = await height(pages(page));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await expect.poll(() => height(pages(page))).toBeCloseTo(dragged, 0);
  });

  test('Pages keeps hugging its row when the window changes size', async ({ page }) => {
    await openEditor(page);
    await page.setViewportSize({ width: 1440, height: 1100 });
    await expect.poll(() => height(pages(page))).toBeCloseTo(87, 0);
  });
});
