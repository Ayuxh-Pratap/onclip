import { expect, test } from '@playwright/test';
import { chat, modeSwitch, openEditor, sidebar, toolbar, width } from './helpers';

const design = (page: import('@playwright/test').Page) =>
  page.getByRole('radio', { name: 'Design' });
const preview = (page: import('@playwright/test').Page) =>
  page.getByRole('radio', { name: 'Preview' });

test.describe('Design / Preview', () => {
  test('opens in Design, with its underline shown', async ({ page }) => {
    await openEditor(page);
    await expect(design(page)).toBeChecked();
    const underline = (radio: import('@playwright/test').Locator) =>
      radio.evaluate((element) => getComputedStyle(element, '::before').opacity);
    expect(await underline(design(page))).toBe('1');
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

  test('p and d switch mode from the keyboard', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await expect(preview(page)).toBeChecked();
    await expect(sidebar(page)).toBeHidden();
    await page.keyboard.press('d');
    await expect(design(page)).toBeChecked();
    await expect(sidebar(page)).toBeVisible();
    await expect(chat(page)).toBeVisible();
  });

  test('the panels come back at the widths they had', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await page.keyboard.press('d');
    await expect.poll(() => width(sidebar(page))).toBe(319);
    await expect.poll(() => width(chat(page))).toBe(307);
  });

  test('typing p in the message field types, and does not switch mode', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('textbox', { name: 'Message' }).pressSequentially('pad');
    await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue('pad');
    await expect(design(page)).toBeChecked();
  });
});

test.describe('toolbar fold', () => {
  test('the drawing tools fold away in Preview, on a spring', async ({ page }) => {
    await openEditor(page);
    const full = await width(toolbar(page));
    expect(full).toBe(351);

    // Every painted frame is recorded in the page, so a busy machine cannot miss the motion.
    const frames = await page.evaluate(async () => {
      const bar = document.querySelector('[role="toolbar"]');
      const seen: number[] = [];
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'p', code: 'KeyP', bubbles: true }),
      );
      for (let frame = 0; frame < 90; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        seen.push(bar?.getBoundingClientRect().width ?? 0);
      }
      return seen;
    });
    // Mid-flight frames exist: narrower than full, not yet folded. A jump cut has none.
    const between = frames.filter((value) => value < full - 1 && value > 205);
    expect(between.length).toBeGreaterThan(3);
    // It only ever narrows, and it comes to rest folded.
    expect(
      frames.every((value, index) => index === 0 || value <= (frames[index - 1] ?? 0) + 0.5),
    ).toBe(true);
    await expect.poll(() => width(toolbar(page))).toBe(204);

    await expect(toolbar(page).getByRole('button', { name: 'Select' })).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: 'Start' })).toBeVisible();
    const folded = toolbar(page).locator('[data-folded]');
    await expect(folded).toHaveCount(2);
    await expect(folded.first()).toHaveCSS('opacity', '0');
    await expect(folded.first()).toHaveAttribute('inert', '');
  });

  test('they unfold in Design', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await expect.poll(() => width(toolbar(page))).toBe(204);
    await page.keyboard.press('d');
    await expect.poll(() => width(toolbar(page))).toBe(351);
    await expect(toolbar(page).getByRole('button', { name: 'Text' })).toBeVisible();
  });

  test('in Preview the toolbar centres across the whole window', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('p');
    await expect.poll(() => width(toolbar(page))).toBe(204);
    const box = await toolbar(page).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0) / 2).toBeCloseTo(720, 0);
  });

  test('with reduced motion the fold lands at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openEditor(page);
    const widths = await page.evaluate(async () => {
      const bar = document.querySelector('[role="toolbar"]');
      const seen: number[] = [];
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'p', code: 'KeyP', bubbles: true }),
      );
      for (let frame = 0; frame < 6; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        seen.push(bar?.getBoundingClientRect().width ?? 0);
      }
      return seen;
    });
    // No frame in between: the first painted width is already the folded one.
    expect(new Set(widths.slice(1))).toEqual(new Set([204]));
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
      await expect(toolbar(page)).toBeVisible();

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

  test('the toolbar centres across the window while the chrome is hidden', async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press('Control+.');
    const box = await toolbar(page).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0) / 2).toBeCloseTo(720, 0);
  });
});

test.describe('rail views', () => {
  test('Artifacts replaces Pages and Designs, and Files brings them back', async ({ page }) => {
    await openEditor(page);
    const files = page.getByRole('button', { name: 'Files' });
    const artifacts = page.getByRole('button', { name: 'Artifacts' });
    await expect(files).toHaveAttribute('aria-pressed', 'true');

    await artifacts.click();
    await expect(artifacts).toHaveAttribute('aria-pressed', 'true');
    await expect(files).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('region', { name: 'Artifacts' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Designs' })).toHaveCount(0);
    await expect(page.getByRole('searchbox', { name: 'Search artifacts' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('No artifacts.');
    // The project stays named above either view.
    await expect(page.getByRole('heading', { level: 1, name: 'Checkout redesign' })).toBeVisible();

    await files.click();
    await expect(page.getByRole('region', { name: 'Designs' })).toBeVisible();
  });

  test('the pressed view wears the pressed fill', async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole('button', { name: 'Files' })).toHaveCSS(
      'background-color',
      'rgba(255, 255, 255, 0.15)',
    );
    await expect(page.getByRole('button', { name: 'Artifacts' })).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    );
  });
});
