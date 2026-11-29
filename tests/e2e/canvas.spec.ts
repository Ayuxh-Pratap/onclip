import { expect, test } from '@playwright/test';
import { camera, canvas, chat, drag, openEditor } from './helpers';

test.describe('canvas camera', () => {
  test('is placed over the nine frames inside the uncovered area at 1440x900', async ({ page }) => {
    await openEditor(page);
    const placed = await camera(page);
    // (1440 - 367 - 355) / 6552: the frames fit the width the panels leave, less the margins.
    expect(placed.zoom).toBeCloseTo(0.109585, 5);
    expect(placed.x).toBeCloseTo(367, 0);
    expect(placed.y).toBeCloseTo(271.27, 1);
  });

  test('clears the panels and bars by the fit margin', async ({ page }) => {
    await openEditor(page);
    const first = await canvas(page).getByRole('button', { name: 'Home' }).boundingBox();
    const last = await canvas(page).getByRole('button', { name: 'Checkout' }).boundingBox();
    expect(first?.x).toBeCloseTo(60 + 259 + 48, 0);
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(1440 - 307 - 48 + 1);
  });

  test('fits by the same rule in a wider window', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openEditor(page);
    expect((await camera(page)).zoom).toBeCloseTo((1920 - 367 - 355) / 6552, 5);
  });

  test('does not move when the window is resized', async ({ page }) => {
    await openEditor(page);
    const before = await camera(page);
    await page.setViewportSize({ width: 1700, height: 1000 });
    await expect(chat(page)).toHaveCSS('width', '307px');
    expect(await camera(page)).toEqual(before);
  });

  test('does not move when a panel is dragged', async ({ page }) => {
    await openEditor(page);
    const before = await camera(page);
    await drag(page, page.getByRole('separator', { name: 'Resize sidebar' }), 80, 0);
    expect(await camera(page)).toEqual(before);
  });

  test('scrolling pans', async ({ page }) => {
    await openEditor(page);
    const before = await camera(page);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(40, 60);
    await expect.poll(async () => (await camera(page)).y).toBeCloseTo(before.y - 60, 0);
    const after = await camera(page);
    expect(after.x).toBeCloseTo(before.x - 40, 0);
    expect(after.zoom).toBe(before.zoom);
  });

  test('Control and scroll zooms at the pointer', async ({ page }) => {
    await openEditor(page);
    const before = await camera(page);
    await page.mouse.move(700, 450);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -200);
    await page.keyboard.up('Control');
    await expect.poll(async () => (await camera(page)).zoom).toBeGreaterThan(before.zoom);
    const after = await camera(page);
    // The canvas point under the pointer stays under the pointer.
    expect((700 - after.x) / after.zoom).toBeCloseTo((700 - before.x) / before.zoom, 0);
  });

  test('dragging empty canvas pans', async ({ page }) => {
    await openEditor(page);
    const before = await camera(page);
    await page.mouse.move(700, 720);
    await page.mouse.down();
    await page.mouse.move(760, 700, { steps: 5 });
    await page.mouse.up();
    const after = await camera(page);
    expect(after.x).toBeCloseTo(before.x + 60, 0);
    expect(after.y).toBeCloseTo(before.y - 20, 0);
  });

  test('View > Zoom to Fit puts the camera back', async ({ page }) => {
    await openEditor(page);
    const placed = await camera(page);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(300, 300);
    await expect.poll(async () => (await camera(page)).x).not.toBeCloseTo(placed.x, 0);

    await page.getByRole('button', { name: 'Editor Shell' }).click();
    await page.getByRole('menuitem', { name: 'View' }).hover();
    await page.getByRole('menuitem', { name: 'Zoom to Fit (Shift+1)' }).click();
    await expect.poll(async () => (await camera(page)).x).toBeCloseTo(placed.x, 0);
    expect((await camera(page)).zoom).toBeCloseTo(placed.zoom, 5);
  });

  test('Shift+1 fits and Shift+0 goes to 100%', async ({ page }) => {
    await openEditor(page);
    const placed = await camera(page);
    await page.keyboard.press('Shift+0');
    await expect.poll(async () => (await camera(page)).zoom).toBe(1);
    await page.keyboard.press('Shift+1');
    await expect.poll(async () => (await camera(page)).zoom).toBeCloseTo(placed.zoom, 5);
  });
});

test.describe('frames', () => {
  test('wear a hairline ring that stays half a pixel on screen', async ({ page }) => {
    await openEditor(page);
    const zoom = (await camera(page)).zoom;
    const ring = page.locator('[data-frame="frame-1"] > div[aria-hidden]').last();
    const border = await ring.evaluate((element) =>
      parseFloat(getComputedStyle(element).borderTopWidth),
    );
    // In canvas units the ring is 0.5 / zoom; the browser snaps a border down to whole pixels.
    expect(border).toBe(Math.floor(0.5 / zoom));
    expect(border * zoom).toBeGreaterThan(0.4);
    expect(border * zoom).toBeLessThanOrEqual(0.5);
    await expect(ring).toHaveCSS('border-top-color', 'rgb(73, 73, 73)');
  });

  test('wear the accent ring at 1.75px while hovered', async ({ page }) => {
    await openEditor(page);
    const zoom = (await camera(page)).zoom;
    const frame = page.locator('[data-frame="frame-2"]');
    const ring = frame.locator('> div[aria-hidden]').last();
    await frame.hover();
    await expect(ring).toHaveCSS('border-top-color', 'rgb(0, 222, 186)');
    const border = await ring.evaluate((element) =>
      parseFloat(getComputedStyle(element).borderTopWidth),
    );
    expect(border).toBe(Math.floor(1.75 / zoom));
    expect(border * zoom).toBeGreaterThan(1.6);

    await page.mouse.move(700, 800);
    await expect(ring).toHaveCSS('border-top-color', 'rgb(73, 73, 73)');
  });

  test('are selected by a press and keep the accent ring', async ({ page }) => {
    await openEditor(page);
    const frame = page.locator('[data-frame="frame-3"]');
    await frame.click();
    await page.mouse.move(700, 800);
    await expect(frame.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    await expect(frame.locator('> div[aria-hidden]').last()).toHaveCSS(
      'border-top-color',
      'rgb(0, 222, 186)',
    );
    // The same frame is marked in the Designs list.
    await expect(
      page
        .getByRole('region', { name: 'Designs' })
        .getByRole('button', { name: 'Pricing — dense' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('show no title at a zoom under 0.18', async ({ page }) => {
    await openEditor(page);
    expect((await camera(page)).zoom).toBeLessThan(0.18);
    await expect(canvas(page).getByText('Home', { exact: true })).toHaveCount(0);
  });

  test('show their titles at 1920 wide, where the zoom passes 0.18', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openEditor(page);
    expect((await camera(page)).zoom).toBeGreaterThanOrEqual(0.18);
    const title = canvas(page).getByText('Home', { exact: true });
    await expect(title).toBeVisible();
    // The title keeps its size on screen: 12px text however far the canvas is zoomed out.
    const height = (await title.boundingBox())?.height ?? 0;
    expect(height).toBeGreaterThan(13);
    expect(height).toBeLessThan(17);
  });

  test('gain and lose their titles as the zoom crosses 0.18', async ({ page }) => {
    await openEditor(page);
    const title = canvas(page).getByText('Home', { exact: true });
    await expect(title).toHaveCount(0);
    await page.keyboard.press('Shift+0');
    await expect(title).toHaveCount(1);
    await page.keyboard.press('Shift+1');
    await expect(title).toHaveCount(0);
  });
});
