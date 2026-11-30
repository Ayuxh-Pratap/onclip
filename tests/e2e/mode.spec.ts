import { expect, test } from '@playwright/test';
import { chat, dock, frame, modeSwitch, openEditor, sidebar, width } from './helpers';

const edit = (page: import('@playwright/test').Page) => page.getByRole('radio', { name: 'Edit' });
const preview = (page: import('@playwright/test').Page) =>
  page.getByRole('radio', { name: 'Preview' });

test.describe('Edit / Preview', () => {
  test('opens in Edit, with its underline shown', async ({ page }) => {
    await openEditor(page);
    await expect(edit(page)).toBeChecked();
    const underline = (radio: import('@playwright/test').Locator) =>
      radio.evaluate((element) => getComputedStyle(element, '::before').opacity);
    expect(await underline(edit(page))).toBe('1');
    expect(await underline(preview(page))).toBe('0');
  });

  test('a press on Preview hides both panels and keeps the switch', async ({ page }) => {
    await openEditor(page);
    await preview(page).click();
    await expect(preview(page)).toBeChecked();
    await expect(sidebar(page)).toBeHidden();
    await expect(chat(page)).toBeHidden();
    await expect(modeSwitch(page)).toBeVisible();
  });

  test('p and e switch mode from the keyboard', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await expect(preview(page)).toBeChecked();
    await expect(sidebar(page)).toBeHidden();
    await page.keyboard.press('e');
    await expect(edit(page)).toBeChecked();
    await expect(sidebar(page)).toBeVisible();
    await expect(chat(page)).toBeVisible();
  });

  test('the panels come back at the widths they had', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await page.keyboard.press('e');
    await expect.poll(() => width(sidebar(page))).toBe(319);
    await expect.poll(() => width(chat(page))).toBe(307);
  });

  test('typing p in the message field types, and does not switch mode', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('textbox', { name: 'Message' }).pressSequentially('pad');
    await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue('pad');
    await expect(edit(page)).toBeChecked();
  });
});

test.describe('Export', () => {
  test('Export beside the switch opens a dialog over the dimmed editor, and Escape closes it', async ({
    page,
  }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Export' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'MP4' })).toBeChecked();
    // The editor stays as it was behind the dialog.
    await expect(page.getByRole('radio', { name: 'Edit' })).toBeChecked();
    await expect(page.locator('[data-slot="dialog-backdrop"]')).toHaveCSS(
      'backdrop-filter',
      'blur(4px)',
    );
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(frame(page)).toBeVisible();
  });
});

test.describe('Preview', () => {
  test('keeps only the video, play and the timecode', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await expect(dock(page)).toBeHidden();
    const playback = page.getByRole('group', { name: 'Playback' });
    await expect(playback.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(playback).toContainText('00:07.00 / 00:30.00');
  });
});

test.describe('hide chrome', () => {
  for (const chord of ['Control+.', 'Control+Backslash']) {
    test(`${chord} hides the panels and the mode band, and brings them back`, async ({ page }) => {
      await openEditor(page);
      await page.keyboard.press(chord);
      await expect(sidebar(page)).toBeHidden();
      await expect(chat(page)).toBeHidden();
      await expect(modeSwitch(page)).toBeHidden();
      await expect(frame(page)).toBeVisible();

      await page.keyboard.press(chord);
      await expect(sidebar(page)).toBeVisible();
      await expect(chat(page)).toBeVisible();
      await expect(modeSwitch(page)).toBeVisible();
    });
  }

  test('works while the message field has focus', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('textbox', { name: 'Message' }).focus();
    await page.keyboard.press('Control+.');
    await expect(chat(page)).toBeHidden();
  });

  test('in Preview the mode band stays, so there is a way back', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await page.keyboard.press('Control+.');
    await expect(modeSwitch(page)).toBeVisible();
    await expect(sidebar(page)).toBeHidden();
  });

  test('the frame centres across the window while the chrome is hidden', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('Control+.');
    await expect
      .poll(async () => {
        const box = await frame(page).boundingBox();
        return (box?.x ?? 0) + (box?.width ?? 0) / 2;
      })
      .toBeCloseTo(720, 0);
  });
});

test.describe('rail views', () => {
  test('the rail shows the six views; each fills the left panel', async ({ page }) => {
    await openEditor(page);
    const media = page.getByRole('button', { name: 'Media', exact: true });
    await media.click();
    await expect(media).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('region', { name: 'Video' })).toBeVisible();
    await page.getByRole('button', { name: 'Overlays', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Add over the video' })).toBeVisible();
    await page.getByRole('button', { name: 'Captions', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Captions' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Designs' })).toHaveCount(0);
    // The project stays named above every view.
    await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue(
      'Sunday Sauce, episode 4',
    );
  });

  test('the pressed view wears the pressed fill', async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole('button', { name: 'Media', exact: true })).toHaveCSS(
      'background-color',
      'rgba(255, 255, 255, 0.15)',
    );
    await expect(page.getByRole('button', { name: 'Music', exact: true })).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    );
  });
});
