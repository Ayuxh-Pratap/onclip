import { expect, test, type Locator, type Page } from '@playwright/test';
import { clip, collectErrors, frame, openEditor, timecode, timeline, tools } from './helpers';

/** The clip's left edge, in window pixels. */
const left = async (locator: Locator): Promise<number> => (await locator.boundingBox())?.x ?? 0;
const widthOf = async (locator: Locator): Promise<number> =>
  (await locator.boundingBox())?.width ?? 0;

/** Presses at `x` pixels in from the clip's left edge and drags it by `dx`, as a person would. */
async function dragClip(page: Page, target: Locator, x: number, dx: number): Promise<void> {
  const box = await target.boundingBox();
  if (box === null) throw new Error('The clip is not on screen.');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + x, y);
  await page.mouse.down();
  await page.mouse.move(box.x + x + dx / 2, y, { steps: 5 });
  await page.mouse.move(box.x + x + dx, y, { steps: 5 });
  await page.mouse.up();
}

const undo = (page: Page) => page.getByRole('button', { name: /^Undo/ });
const redo = (page: Page) => page.getByRole('button', { name: /^Redo/ });

test.describe('the timeline', () => {
  test('opens with five tracks, the clips on them, and the playhead at 7 seconds', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await openEditor(page);
    await expect(page.locator('[data-lane]')).toHaveCount(5);
    await expect(page.locator('[data-clip]')).toHaveCount(8);
    await expect(timecode(page)).toHaveText('00:07.00 / 00:30.00');
    // 30px a second, from the lanes' left edge.
    const lanes = await left(page.locator('[data-lane="video"]'));
    const playhead = await left(page.locator('[data-playhead]'));
    expect(playhead - lanes).toBeCloseTo(210, 0);
    expect(errors).toEqual([]);
  });

  test('tints each kind of clip with its colour', async ({ page }) => {
    await openEditor(page);
    await expect(clip(page, 'x1')).toHaveCSS('background-color', 'rgba(165, 147, 255, 0.2)');
    await expect(clip(page, 'o1')).toHaveCSS('background-color', 'rgba(255, 159, 107, 0.2)');
    await expect(clip(page, 'm1')).toHaveCSS('background-color', 'rgba(242, 207, 91, 0.2)');
    await expect(clip(page, 'v1')).toHaveCSS('background-color', 'rgb(42, 42, 42)');
  });

  test('a press on a clip selects it and moves the playhead there', async ({ page }) => {
    await openEditor(page);
    const plating = clip(page, 'v3');
    await plating.click({ position: { x: 60, y: 10 } });
    await expect(plating).toHaveAttribute('aria-pressed', 'true');
    await expect(clip(page, 'x2')).toHaveAttribute('aria-pressed', 'false');
    await expect(timecode(page)).toHaveText('00:17.00 / 00:30.00');
  });

  test('a drag moves a clip, snaps it to a neighbour, and one undo puts it back', async ({
    page,
  }) => {
    await openEditor(page);
    const voice = clip(page, 'o1');
    const before = await left(voice);
    // 2 seconds right, which lands on the lower third's start at 0:04.
    await dragClip(page, voice, 80, 58);
    await expect.poll(() => left(voice)).toBeCloseTo(before + 60, 0);
    await expect(undo(page)).toHaveAccessibleName('Undo: Moved Voiceover take 3.wav to 00:04.00');

    await undo(page).click();
    await expect.poll(() => left(voice)).toBeCloseTo(before, 0);
    await expect(redo(page)).toHaveAccessibleName('Redo: Moved Voiceover take 3.wav to 00:04.00');
    await redo(page).click();
    await expect.poll(() => left(voice)).toBeCloseTo(before + 60, 0);
  });

  test('a drag never pushes a clip into its neighbour', async ({ page }) => {
    await openEditor(page);
    const tomato = clip(page, 'v2');
    const before = await left(tomato);
    await dragClip(page, tomato, 60, 90);
    await page.waitForTimeout(200);
    expect(await left(tomato)).toBeCloseTo(before, 0);
  });

  test('dragging an edge trims the clip', async ({ page }) => {
    await openEditor(page);
    // The whole video in view, so the last clip's right edge is on screen.
    await page.getByRole('button', { name: 'Zoom out' }).click();
    const street = clip(page, 'v4');
    const width = await widthOf(street);
    const box = await street.boundingBox();
    // From its right edge, 2 seconds back.
    await dragClip(page, street, (box?.width ?? 0) - 2, -60);
    await expect.poll(() => widthOf(street)).toBeCloseTo(width - 60, 0);
    await expect(undo(page)).toHaveAccessibleName(/^Undo: Trimmed Street outro\.mp4/);
  });

  test('the cut tool splits a clip where it is pressed', async ({ page }) => {
    await openEditor(page);
    await tools(page).getByRole('button', { name: 'Cut' }).click();
    await clip(page, 'v1').click({ position: { x: 90, y: 10 } });
    await expect(page.locator('[data-lane="video"] [data-clip]')).toHaveCount(5);
    await expect(undo(page)).toHaveAccessibleName('Undo: Split Kitchen wide.mp4 at 00:03.00');
  });

  test('s splits the selected clip at the playhead; Control+Z and Control+Shift+Z undo and redo', async ({
    page,
  }) => {
    await openEditor(page);
    await page.keyboard.press('s');
    await expect(page.locator('[data-lane="text"] [data-clip]')).toHaveCount(3);
    await page.keyboard.press('Control+z');
    await expect(page.locator('[data-lane="text"] [data-clip]')).toHaveCount(2);
    await page.keyboard.press('Control+Shift+z');
    await expect(page.locator('[data-lane="text"] [data-clip]')).toHaveCount(3);
  });

  test('a press on the ruler moves the playhead, and a drag scrubs', async ({ page }) => {
    await openEditor(page);
    // The ruler runs above the first lane.
    const lanes = await page.locator('[data-lane="text"]').boundingBox();
    const y = (lanes?.y ?? 0) - 10;
    await page.mouse.click((lanes?.x ?? 0) + 300, y);
    await expect(timecode(page)).toHaveText('00:10.00 / 00:30.00');
    await page.mouse.move((lanes?.x ?? 0) + 300, y);
    await page.mouse.down();
    await page.mouse.move((lanes?.x ?? 0) + 450, y, { steps: 5 });
    await page.mouse.up();
    await expect(timecode(page)).toHaveText('00:15.00 / 00:30.00');
  });

  test('a press on an empty part of a lane clears the selection', async ({ page }) => {
    await openEditor(page);
    const lane = page.locator('[data-lane="voice"]');
    const box = await lane.boundingBox();
    await page.mouse.click((box?.x ?? 0) + 15, (box?.y ?? 0) + 16);
    await expect(clip(page, 'x2')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Delete clip' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('Space plays and pauses, and the playhead moves', async ({ page }) => {
    await openEditor(page);
    await timeline(page).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Pause' }).first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.keyboard.press('Space');
    const text = (await timecode(page).textContent()) ?? '';
    // It moved on from 7 seconds, and stopped well before the end.
    expect(text).toMatch(/^00:(0[7-9]|1\d)\.\d\d \/ 00:30\.00$/);
    expect(text).not.toBe('00:07.00 / 00:30.00');
  });

  test('the arrow keys step a frame, and Shift steps a second', async ({ page }) => {
    await openEditor(page);
    await timeline(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(timecode(page)).toHaveText('00:07.03 / 00:30.00');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(timecode(page)).toHaveText('00:06.03 / 00:30.00');
    await page.keyboard.press('Home');
    await expect(timecode(page)).toHaveText('00:00.00 / 00:30.00');
  });

  test('zooms with its buttons and the keys, and fits the length into view', async ({ page }) => {
    await openEditor(page);
    const kitchen = clip(page, 'v1');
    expect(await widthOf(kitchen)).toBeCloseTo(240, 0);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(() => widthOf(kitchen)).toBeCloseTo(304, 0);
    await page.keyboard.press('-');
    await expect.poll(() => widthOf(kitchen)).toBeCloseTo(240, 0);
    await page.getByRole('button', { name: 'Fit timeline' }).click();
    const viewport = await page
      .locator('[data-lane="video"]')
      .evaluate((lane) => lane.closest('.overflow-auto')?.clientWidth ?? 0);
    await expect.poll(() => widthOf(kitchen)).toBeCloseTo((viewport / 30) * 8, -1);
  });

  test('Fit fills the view with the whole video, and a second press goes back', async ({
    page,
  }) => {
    await openEditor(page);
    const kitchen = clip(page, 'v1');
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const before = await widthOf(kitchen);
    await page.getByRole('button', { name: 'Fit timeline' }).click();
    await expect.poll(() => widthOf(kitchen)).not.toBeCloseTo(before, 0);
    await page.getByRole('button', { name: 'Back to the zoom before' }).click();
    await expect.poll(() => widthOf(kitchen)).toBeCloseTo(before, 0);
  });

  test('the wheel moves through time; Shift and the wheel zoom around the pointer', async ({
    page,
  }) => {
    await openEditor(page);
    const kitchen = clip(page, 'v1');
    const lane = page.locator('[data-lane="music"]');
    const scroller = lane.locator('xpath=ancestor::div[contains(@class,"overflow-auto")][1]');
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const box = await lane.boundingBox();
    await page.mouse.move((box?.x ?? 0) + 300, (box?.y ?? 0) + 10);
    await page.mouse.wheel(0, 120);
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(100);
    await page.mouse.wheel(0, -500);
    await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBe(0);
    const before = await widthOf(kitchen);
    await page.keyboard.down('Shift');
    await page.mouse.wheel(0, -200);
    await page.keyboard.up('Shift');
    await expect.poll(() => widthOf(kitchen)).toBeGreaterThan(before);
    // The moment under the pointer is still under it.
    const lanes = await lane.boundingBox();
    const zoom = (await widthOf(kitchen)) / 8;
    const time = 300 / (before / 8);
    expect((lanes?.x ?? 0) + time * zoom).toBeCloseTo((box?.x ?? 0) + 300, -1);
  });
  test('the playhead is dragged by its head', async ({ page }) => {
    await openEditor(page);
    const head = page.locator('[data-playhead-head]');
    const box = await head.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 6 });
    await page.mouse.up();
    // Two seconds on, give or take the pixel the head was grabbed by.
    await expect(timecode(page)).toHaveText(/^00:0(8\.9|9\.0)\d \/ 00:30\.00$/);
  });

  test('a drag on the ruler selects no text', async ({ page }) => {
    await openEditor(page);
    const ruler = await page.locator('[data-ruler]').boundingBox();
    const y = (ruler?.y ?? 0) + 6;
    await page.mouse.move((ruler?.x ?? 0) + 30, y);
    await page.mouse.down();
    await page.mouse.move((ruler?.x ?? 0) + 400, y + 80, { steps: 8 });
    await page.mouse.up();
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');
  });

  test('holding H pans, and letting go brings the tool back; a tap keeps the pan tool', async ({
    page,
  }) => {
    await openEditor(page);
    const select = page.getByRole('group', { name: 'Timeline tools' }).getByRole('button', {
      name: 'Select',
    });
    const pan = page.getByRole('group', { name: 'Timeline tools' }).getByRole('button', {
      name: 'Pan',
    });
    await page.keyboard.down('h');
    await expect(pan).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(400);
    await page.keyboard.up('h');
    await expect(select).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('h');
    await expect(pan).toHaveAttribute('aria-pressed', 'true');
  });
  test('the ruler reaches across the whole view, past the end of the video', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Zoom out' }).click();
    await page.getByRole('button', { name: 'Zoom out' }).click();
    const ruler = await page.locator('[data-ruler]').boundingBox();
    const view = await page
      .locator('[data-ruler]')
      .locator('xpath=ancestor::div[contains(@class,"overflow-auto")][1]')
      .boundingBox();
    expect(ruler?.width ?? 0).toBeGreaterThanOrEqual((view?.width ?? 0) - 1);
  });

  test('the pan hand moves the tracks up and down only, and selects nothing', async ({ page }) => {
    await openEditor(page);
    // A short dock, so the five tracks run past its bottom.
    await page.getByRole('separator', { name: 'Resize timeline' }).focus();
    await page.keyboard.press('End');
    await page.keyboard.press('h');
    const lane = page.locator('[data-lane="text"]');
    const scroller = lane.locator('xpath=ancestor::div[contains(@class,"overflow-auto")][1]');
    const box = await clip(page, 'v2').boundingBox();
    await page.mouse.move((box?.x ?? 0) + 40, (box?.y ?? 0) + 10);
    await page.mouse.down();
    await page.mouse.move((box?.x ?? 0) - 160, (box?.y ?? 0) - 40, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await scroller.evaluate((element) => element.scrollLeft)).toBe(0);
    await expect(clip(page, 'v2')).toHaveAttribute('aria-pressed', 'false');
  });
  test('a track is muted and locked from the menu on its icon', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('group', { name: 'Music' }).click({ button: 'right' });
    const menu = page.getByRole('menu');
    await menu.getByRole('menuitemcheckbox', { name: 'Mute' }).click();
    await expect(clip(page, 'm1')).toHaveCSS('opacity', '0.5');
    await menu.getByRole('menuitemcheckbox', { name: 'Lock' }).click();
    await expect(menu.getByRole('menuitemcheckbox', { name: 'Lock' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('the clips fade out at the left edge once the view has scrolled', async ({ page }) => {
    await openEditor(page);
    const lane = page.locator('[data-lane="music"]');
    const scroller = lane.locator('xpath=ancestor::div[contains(@class,"overflow-auto")][1]');
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const mask = () => scroller.evaluate((element) => getComputedStyle(element).maskImage);
    expect(await mask()).toContain('gradient');
    const box = await lane.boundingBox();
    await page.mouse.move((box?.x ?? 0) + 300, (box?.y ?? 0) + 10);
    await page.mouse.wheel(0, 200);
    await expect.poll(mask).toMatch(/24px/);
  });
});

test.describe('the player', () => {
  test('fits a 16:9 frame and names the format above it', async ({ page }) => {
    await openEditor(page);
    const box = await frame(page).boundingBox();
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(16 / 9, 1);
    await expect(page.getByRole('combobox', { name: 'Aspect ratio' })).toHaveText(/16:9/);
    await expect(page.getByText('1920 × 1080')).toBeVisible();
  });

  test('switches to 9:16 from the format menu, as one undoable edit', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('combobox', { name: 'Aspect ratio' }).click();
    await page.getByRole('option', { name: '9:16' }).click();
    await expect
      .poll(async () => {
        const box = await frame(page).boundingBox();
        return (box?.width ?? 0) / (box?.height ?? 1);
      })
      .toBeCloseTo(9 / 16, 1);
    await expect(undo(page)).toHaveAccessibleName('Undo: Set aspect ratio to 9:16');
  });

  test('a title dragged in the player moves, and undo puts it back', async ({ page }) => {
    await openEditor(page);
    const title = page.getByRole('button', { name: 'Lina Moreau · Episode 4, in the player' });
    const before = await title.boundingBox();
    await dragClip(page, title, 20, 100);
    await expect
      .poll(async () => (await title.boundingBox())?.x ?? 0)
      .toBeCloseTo((before?.x ?? 0) + 100, 0);
    await expect(undo(page)).toHaveAccessibleName(
      'Undo: Moved "Lina Moreau · Episode 4" in the player',
    );
    await undo(page).click();
    await expect
      .poll(async () => (await title.boundingBox())?.x ?? 0)
      .toBeCloseTo(before?.x ?? 0, 0);
  });

  test('in Preview the panels and the timeline step aside and the frame grows', async ({
    page,
  }) => {
    await openEditor(page);
    const before = (await frame(page).boundingBox())?.width ?? 0;
    await page.keyboard.press('p');
    await expect(timeline(page)).toBeHidden();
    await expect
      .poll(async () => (await frame(page).boundingBox())?.width ?? 0)
      .toBeGreaterThan(before);
    await expect(
      page.getByRole('group', { name: 'Playback' }).getByRole('button', { name: 'Play' }),
    ).toBeVisible();
  });
});
