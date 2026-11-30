import { expect, test, type Page } from '@playwright/test';
import { clip, frame, openEditor, timecode } from './helpers';

// Slice 2: several clips, nudges, ripple delete, copy and paste, markers, J/K/L, moving a clip
// between tracks, and the left panel as the control panel. Every behaviour as a person does it.

test.use({ viewport: { width: 1440, height: 900 } });

const centre = async (page: Page, id: string) => {
  const box = await clip(page, id).boundingBox();
  if (box === null) throw new Error(`${id} is not on screen.`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};

const pressed = (page: Page, id: string) => clip(page, id).getAttribute('aria-pressed');

test.describe('several clips', () => {
  test('Shift and a click add a clip to the selection, and take it away', async ({ page }) => {
    await openEditor(page);
    await clip(page, 'v3').click({ modifiers: ['Shift'] });
    expect(await pressed(page, 'x2')).toBe('true');
    expect(await pressed(page, 'v3')).toBe('true');
    await clip(page, 'x2').click({ modifiers: ['Shift'] });
    expect(await pressed(page, 'x2')).toBe('false');
    await expect(page.getByRole('heading', { name: 'Plating.mp4' })).toBeVisible();
  });

  test('Shift and a drag on an empty part of a lane draw a box that selects', async ({ page }) => {
    await openEditor(page);
    const lane = await page.locator('[data-lane="voice"]').boundingBox();
    const v1 = await centre(page, 'v1');
    if (lane === null) throw new Error('No voice lane.');
    // From the empty start of the voiceover lane, up over Video and Overlays.
    await page.keyboard.down('Shift');
    await page.mouse.move(lane.x + 4, lane.y + lane.height / 2);
    await page.mouse.down();
    await page.mouse.move(v1.x, v1.box.y - 20, { steps: 6 });
    await expect(page.locator('[data-select-box]')).toBeVisible();
    await page.mouse.up();
    await page.keyboard.up('Shift');
    await expect(page.locator('[data-select-box]')).toHaveCount(0);
    expect(await pressed(page, 'v1')).toBe('true');
    expect(await pressed(page, 'x1')).toBe('true');
    await expect(page.getByRole('heading', { name: /^\d clips$/ })).toBeVisible();
  });

  test('dragging one of several selected clips moves them together', async ({ page }) => {
    await openEditor(page);
    await clip(page, 'x1').click({ modifiers: ['Shift'] });
    const before1 = (await centre(page, 'x1')).box.x;
    const before2 = (await centre(page, 'x2')).box.x;
    const from = await centre(page, 'x2');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await centre(page, 'x1')).box.x - before1).toBeCloseTo(60, -1);
    expect((await centre(page, 'x2')).box.x - before2).toBeCloseTo(60, -1);
    await expect(page.getByRole('button', { name: 'Undo: Moved 2 clips' })).toBeVisible();
  });
});

test.describe('editing keys', () => {
  test('Alt and an arrow nudge a frame, with Shift a second; each press undoes alone', async ({
    page,
  }) => {
    await openEditor(page);
    const start = (await centre(page, 'x2')).box.x;
    await page.keyboard.press('Alt+Shift+ArrowRight');
    await expect.poll(async () => (await centre(page, 'x2')).box.x - start).toBeCloseTo(30, 0);
    await page.keyboard.press('Alt+ArrowLeft');
    await expect(
      page.getByRole('button', { name: /^Undo: Nudged .* earlier by 1 frame$/ }),
    ).toBeVisible();
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await centre(page, 'x2')).box.x).toBeCloseTo(start, 0);
  });

  test('Shift+Delete deletes a shot and closes the gap', async ({ page }) => {
    await openEditor(page);
    await clip(page, 'v2').click();
    const v2 = (await centre(page, 'v2')).box.x;
    await page.keyboard.press('Shift+Delete');
    await expect(clip(page, 'v2')).toHaveCount(0);
    await expect.poll(async () => (await centre(page, 'v3')).box.x).toBeCloseTo(v2, 0);
  });

  test('Control+C and Control+V paste a copy at the playhead, selected', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('Control+c');
    await page.keyboard.press('End');
    await page.keyboard.press('Control+v');
    await expect(page.locator('[data-lane="text"] [data-clip]')).toHaveCount(3);
    await expect(page.getByRole('button', { name: /^Undo: Pasted/ })).toBeVisible();
    await expect(page.locator('[data-lane="text"] [aria-pressed="true"]')).toHaveCount(1);
    expect(await pressed(page, 'x2')).toBe('false');
  });

  test('M adds a marker; Shift+M and Alt+M jump between markers', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('m');
    await expect(page.getByRole('button', { name: 'Marker 1, 0:07' })).toBeVisible();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+m');
    await expect(timecode(page)).toContainText('00:07.00');
    await page.keyboard.press('End');
    await page.keyboard.press('Alt+m');
    await expect(timecode(page)).toContainText('00:07.00');
  });

  test('a pressed marker is chosen, nudged with Alt and an arrow, and deleted', async ({
    page,
  }) => {
    await openEditor(page);
    await page.keyboard.press('m');
    await page.keyboard.press('End');
    await page.getByRole('button', { name: 'Marker 1, 0:07' }).click();
    await expect(page.getByRole('button', { name: 'Marker 1, 0:07' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('heading', { name: 'Marker' })).toBeVisible();
    await page.keyboard.press('Alt+Shift+ArrowRight');
    await expect(page.getByRole('button', { name: 'Marker 1, 0:08' })).toBeVisible();
    await page.keyboard.press('Delete');
    await expect(page.getByRole('button', { name: /^Marker 1/ })).toHaveCount(0);
  });

  test('a marker is dragged along the ruler and deleted from its menu', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('m');
    // Move the playhead away: its head sits over a marker added where it is.
    await page.keyboard.press('End');
    const flag = page.getByRole('button', { name: 'Marker 1, 0:07' });
    const box = await flag.boundingBox();
    if (box === null) throw new Error('No marker.');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByRole('button', { name: 'Marker 1, 0:10' })).toBeVisible();
    await page.getByRole('button', { name: 'Marker 1, 0:10' }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.getByRole('button', { name: /^Marker 1/ })).toHaveCount(0);
  });

  test('L plays forward faster on each press, J backward, K stops', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('l');
    await page.keyboard.press('l');
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await page.keyboard.press('k');
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    const at = await timecode(page).textContent();
    await page.keyboard.press('j');
    await expect.poll(() => timecode(page).textContent()).not.toBe(at);
    await page.keyboard.press('k');
    const after = (await timecode(page).textContent()) ?? '';
    expect(after.localeCompare(at ?? '')).toBeLessThan(0);
  });
});

test.describe('moving a clip to another track', () => {
  test('music dragged down onto the voiceover lane moves there', async ({ page }) => {
    await openEditor(page);
    const from = await centre(page, 'm1');
    const voice = await page.locator('[data-lane="voice"]').boundingBox();
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, (voice?.y ?? 0) + 10, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('[data-lane="voice"] [data-clip="m1"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /^Undo: Moved .* to Voiceover$/ })).toBeVisible();
  });
});

test.describe('the left panel', () => {
  test("a track's + opens its view, where the switches agree with the menu", async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Add music' }).click();
    await expect(page.getByRole('region', { name: 'Add music' })).toBeVisible();
    await page.getByRole('switch', { name: 'Mute' }).click();
    await expect(clip(page, 'm1')).toHaveCSS('opacity', '0.5');
    await page.getByRole('group', { name: 'Music', exact: true }).click({ button: 'right' });
    await expect(page.getByRole('menuitemcheckbox', { name: 'Mute' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('Inspect changes the title in the player, as one undoable edit', async ({ page }) => {
    await openEditor(page);
    const title = page.getByRole('button', { name: 'Lina Moreau · Episode 4, in the player' });
    const before = (await title.boundingBox())?.height ?? 0;
    const size = page.getByRole('textbox', { name: 'Size' });
    await size.fill('60');
    await size.press('Enter');
    await expect.poll(async () => (await title.boundingBox())?.height ?? 0).toBeGreaterThan(before);
    await expect(page.getByRole('button', { name: /^Undo: Set .* size to 60$/ })).toBeVisible();
  });

  test('a photo chosen from the media in Overlays shows in the player', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Overlays', exact: true }).click();
    await page.getByRole('button', { name: 'Add media over the video' }).click();
    await page
      .getByRole('dialog', { name: 'Add media over the video' })
      .getByRole('button', { name: 'Add Market stall.jpg over the video' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Add media over the video' })).toHaveCount(0);
    // It lands in the first free room on Overlays; a press on it there moves the playhead in.
    await page.getByRole('button', { name: /^Market stall.jpg, / }).click();
    await expect(
      frame(page).getByRole('button', { name: 'Market stall.jpg, in the player' }),
    ).toBeVisible();
  });

  test('a file dragged from the media drops on the timeline where it is let go', async ({
    page,
  }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    const lane = await page.locator('[data-lane="music"]').boundingBox();
    await page
      .getByRole('button', { name: 'Add Late espresso.mp3 at the playhead' })
      .dragTo(page.locator('[data-lane="music"]'), {
        targetPosition: { x: (lane?.width ?? 0) - 20, y: 10 },
      });
    await expect(page.locator('[data-lane="music"] [data-clip]')).toHaveCount(2);
  });

  test('an import shows its progress and adds the files to the media', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    await page.getByRole('button', { name: 'Add media' }).click();
    await expect(page.getByRole('progressbar').first()).toBeVisible();
    // Editing goes on meanwhile.
    await page.getByRole('button', { name: 'Music', exact: true }).click();
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Add Market walk.mp4 at the playhead' }),
    ).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveCount(0);
  });

  test('a shape is added over the video from the Shape menu', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Overlays', exact: true }).click();
    await page.getByRole('button', { name: 'Add a shape' }).click();
    await page.getByRole('menuitem', { name: 'Circle' }).click();
    await expect(page.locator('[data-lane="text"] [data-clip]')).toHaveCount(3);
    await expect(
      page.getByRole('button', { name: 'Undo: Added Circle over the video' }),
    ).toBeVisible();
    await expect(page.locator('[data-view="inspect"]')).toBeVisible();
  });

  test('a change in Inspect plays the clip again from its start', async ({ page }) => {
    await openEditor(page);
    // The opening title is short (0:00.30 to 0:03.70), so the replay is over quickly.
    await clip(page, 'x1').click();
    await page.keyboard.press('End');
    await page.getByRole('radio', { name: 'Fade' }).click();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible({
      timeout: 8_000,
    });
    await expect(timecode(page)).toContainText('00:03.70');
  });

  test('Add text adds a text, and its style changes its look in the player', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Overlays', exact: true }).click();
    await page.getByRole('button', { name: 'Add text' }).click();
    const text = frame(page).getByRole('button', { name: 'A line of text, in the player' });
    await expect(text).toBeVisible();
    const before = (await text.boundingBox())?.height ?? 0;
    await page.getByRole('radio', { name: 'Title' }).click();
    await expect.poll(async () => (await text.boundingBox())?.height ?? 0).toBeGreaterThan(before);
  });

  test('the media shows as a list or as a grid of cards', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    const basil = page.getByRole('button', { name: 'Add Basil.mp4 at the playhead' });
    const listHeight = (await basil.boundingBox())?.height ?? 0;
    await page.getByRole('button', { name: 'Grid' }).click();
    await expect
      .poll(async () => (await basil.boundingBox())?.height ?? 0)
      .toBeGreaterThan(listHeight * 2);
    await page.getByRole('button', { name: 'List' }).click();
    await expect.poll(async () => (await basil.boundingBox())?.height ?? 0).toBe(listHeight);
  });

  test('a file in use is marked, and deleting it warns, then takes its clips too', async ({
    page,
  }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Media', exact: true }).click();
    const kitchen = page.getByRole('button', { name: 'Add Kitchen wide.mp4 at the playhead' });
    await expect(kitchen).toHaveAttribute('data-in-use', '1');
    await kitchen.click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Delete from media' }).click();
    const warning = page.getByRole('alertdialog', { name: 'Delete Kitchen wide.mp4?' });
    await warning.getByRole('button', { name: 'Delete file and clip' }).click();
    await expect(kitchen).toHaveCount(0);
    await expect(clip(page, 'v1')).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect(clip(page, 'v1')).toHaveCount(1);
  });

  test('Replay on change can be switched off in the bar', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Replay on change' }).click();
    await page.keyboard.press('End');
    await page.getByRole('radio', { name: 'Rise' }).click();
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    await expect(timecode(page)).toContainText('00:30.00');
  });

  test('Start and Length in Inspect move and stretch the clip', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Replay on change' }).click();
    const before = (await clip(page, 'x2').boundingBox())?.width ?? 0;
    const length = page.getByRole('textbox', { name: 'Length' });
    await length.fill('4');
    await length.press('Enter');
    await expect
      .poll(async () => (await clip(page, 'x2').boundingBox())?.width ?? 0)
      .toBeCloseTo(before / 2, -1);
  });

  test('the shortcuts list is in two columns', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('menuitem', { name: 'Keyboard shortcuts' }).click();
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    const playback = await dialog.getByRole('region', { name: 'Playback' }).boundingBox();
    const edit = await dialog.getByRole('region', { name: 'Edit' }).boundingBox();
    expect(edit?.x ?? 0).toBeGreaterThan((playback?.x ?? 0) + (playback?.width ?? 0) - 1);
  });

  test('the project is renamed in its header, and Share opens', async ({ page }) => {
    await openEditor(page);
    const name = page.getByRole('textbox', { name: 'Project name' });
    await name.fill('Sunday Sauce, cut 2');
    await name.press('Enter');
    await expect(name).toHaveValue('Sunday Sauce, cut 2');
    await expect(page.getByLabel('Format')).toHaveText('16:9 · 0:30 · 30 fps');
    await page.getByRole('button', { name: 'Share' }).click();
    await expect(page.getByRole('dialog', { name: 'Share' })).toBeVisible();
  });
});

test.describe('the dock bar when it is narrow', () => {
  const edges = async (page: Page, zone: string) =>
    page.locator(`[data-zone="${zone}"]`).evaluate((element) => {
      const children = [...element.children];
      return {
        left: children[0]?.getBoundingClientRect().left ?? 0,
        right: children.at(-1)?.getBoundingClientRect().right ?? 0,
      };
    });

  test('keeps play centred while both sides fit', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openEditor(page);
    await expect(page.locator('[data-layout="centred"]')).toHaveCount(1);
    await expect(page.getByRole('slider', { name: 'Timeline zoom' })).toBeVisible();
  });

  test('moves play next to the start group, without overlapping it, when they do not', async ({
    page,
  }) => {
    await openEditor(page);
    await expect(page.locator('[data-layout="compact"]')).toHaveCount(1);
    const start = await edges(page, 'start');
    const middle = await edges(page, 'middle');
    const end = await edges(page, 'end');
    expect(middle.left).toBeGreaterThan(start.right);
    expect(end.left).toBeGreaterThan(middle.right);
  });

  test('drops the zoom slider and its − and + when narrower still, so nothing overlaps', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openEditor(page);
    await expect(page.getByRole('slider', { name: 'Timeline zoom' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Fit timeline' })).toBeVisible();
    const start = await edges(page, 'start');
    const middle = await edges(page, 'middle');
    const end = await edges(page, 'end');
    expect(middle.left).toBeGreaterThan(start.right);
    expect(end.left).toBeGreaterThan(middle.right);
    // The keys still zoom.
    const kitchen = clip(page, 'v1');
    const before = (await kitchen.boundingBox())?.width ?? 0;
    await page.keyboard.press('=');
    await expect
      .poll(async () => (await kitchen.boundingBox())?.width ?? 0)
      .toBeGreaterThan(before);
  });
});
