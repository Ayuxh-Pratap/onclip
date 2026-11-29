import { expect, type Locator, type Page } from '@playwright/test';

/** Opens the editor and waits until the canvas camera has been placed and the fonts are in. */
export async function openEditor(page: Page): Promise<void> {
  await page.goto('/');
  await expect(canvas(page)).toHaveAttribute('data-placed', '');
  await page.evaluate(() => document.fonts.ready);
}

export const canvas = (page: Page): Locator => page.getByRole('group', { name: 'Canvas' });
export const sidebar = (page: Page): Locator =>
  page.getByRole('complementary', { name: 'Sidebar' });
export const chat = (page: Page): Locator => page.getByRole('complementary', { name: 'Chat' });
export const toolbar = (page: Page): Locator => page.getByRole('toolbar', { name: 'Canvas tools' });
export const modeSwitch = (page: Page): Locator =>
  page.getByRole('radiogroup', { name: 'Editor mode' });

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/** The canvas camera, read from the transform the world is painted with. */
export async function camera(page: Page): Promise<Camera> {
  return canvas(page)
    .locator('> div')
    .first()
    .evaluate((world) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(world).transform);
      return { x: matrix.e, y: matrix.f, zoom: matrix.a };
    });
}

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
