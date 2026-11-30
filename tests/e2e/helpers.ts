import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Opens the editor and waits until it has hydrated (the player has measured its stage and sized
 * the frame, which only the browser does) and the fonts are in. Until then no shortcut is
 * registered.
 */
export async function openEditor(page: Page): Promise<void> {
  await page.goto('/');
  await expect(timeline(page)).toBeVisible();
  await expect.poll(async () => (await frame(page).boundingBox())?.width ?? 0).toBeGreaterThan(100);
  await page.evaluate(() => document.fonts.ready);
}

export const timeline = (page: Page): Locator =>
  page.getByRole('group', { name: 'Timeline', exact: true });
export const dock = (page: Page): Locator => page.getByRole('region', { name: 'Timeline dock' });
export const player = (page: Page): Locator => page.getByRole('region', { name: 'Player' });
export const frame = (page: Page): Locator => page.locator('[data-frame]');
export const clip = (page: Page, id: string): Locator => page.locator(`[data-clip="${id}"]`);
export const timecode = (page: Page): Locator => page.getByLabel('Timecode');
export const sidebar = (page: Page): Locator =>
  page.getByRole('complementary', { name: 'Sidebar' });
export const chat = (page: Page): Locator => page.getByRole('complementary', { name: 'Chat' });
/** The timeline tools (Select, Cut, Pan) in the dock bar. */
export const tools = (page: Page): Locator => page.getByRole('group', { name: 'Timeline tools' });
export const modeSwitch = (page: Page): Locator =>
  page.getByRole('radiogroup', { name: 'Editor mode' });

export async function width(locator: Locator): Promise<number> {
  return (await locator.boundingBox())?.width ?? 0;
}

/** Drags from the centre of `handle` by the given distance, in steps, as a person would. */
export async function drag(page: Page, handle: Locator, dx: number, dy: number): Promise<void> {
  const box = await handle.boundingBox();
  if (box === null) throw new Error('The handle is not on screen.');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

/** Collects page errors and console errors; assert it is empty at the end of a test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}
