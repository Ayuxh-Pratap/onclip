import { expect, test } from '@playwright/test';
import { chat, openEditor } from './helpers';

type Page = import('@playwright/test').Page;

const log = (page: Page) => page.getByRole('log', { name: 'Conversation' });
const prompts = (page: Page) => log(page).locator('article[data-role="user"]');
const scroller = (page: Page) => log(page).locator('xpath=..');
const field = (page: Page) => page.getByRole('textbox', { name: 'Message' });

async function scrollState(page: Page) {
  return scroller(page).evaluate((element) => ({
    top: element.scrollTop,
    end: element.scrollHeight - element.clientHeight,
  }));
}

test.describe('transcript', () => {
  test('opens scrolled to its end', async ({ page }) => {
    await openEditor(page);
    const { top, end } = await scrollState(page);
    expect(end).toBeGreaterThan(500);
    expect(top).toBeCloseTo(end, 0);
    await expect(log(page).getByText('16.4s')).toBeInViewport();
  });

  /**
   * Scrolls so that the prompt at `index` would sit `top` pixels under the transcript's top edge
   * if nothing were pinned. Its place is read from the reply above it, which never pins: a pinned
   * prompt reports where it is stuck, not where it belongs.
   */
  async function scrollPromptTo(page: Page, index: number, top: number): Promise<void> {
    await scroller(page).evaluate(
      (element, [which, offset]) => {
        const prompt = element.querySelectorAll<HTMLElement>('article[data-role="user"]')[which];
        const above = prompt?.previousElementSibling;
        const gap = 8;
        const place =
          above instanceof HTMLElement ? above.offsetTop + above.offsetHeight + gap : gap;
        element.scrollTop = place - offset;
      },
      [index, top] as const,
    );
  }

  const stuckValue = (page: Page, index: number) =>
    prompts(page)
      .nth(index)
      .evaluate((element) => element.style.getPropertyValue('--stuck'));

  test('pins the last prompt that was scrolled past, 8px under the top', async ({ page }) => {
    await openEditor(page);
    // The fifth prompt is 50px past the top; the sixth is still well below it.
    await scrollPromptTo(page, 4, -50);
    const pinned = prompts(page).nth(4);
    await expect(pinned).toHaveAttribute('data-stuck');
    await expect(pinned).toHaveCSS('position', 'sticky');
    const viewport = await scroller(page).boundingBox();
    const box = await pinned.boundingBox();
    expect((box?.y ?? 0) - (viewport?.y ?? 0)).toBeCloseTo(8, 0);
    // One at a time: the earlier prompts are not stuck.
    await expect(log(page).locator('article[data-stuck]')).toHaveCount(1);
  });

  test('the next prompt pushes the pinned one out, keeping an 8px gap', async ({ page }) => {
    await openEditor(page);
    // The fifth prompt is 30px under the top: inside the pinned row's 8 + 56 + 8.
    await scrollPromptTo(page, 4, 30);
    const pinned = prompts(page).nth(3);
    const next = prompts(page).nth(4);
    await expect(pinned).toHaveAttribute('data-stuck');
    await expect(pinned).toHaveCSS('position', 'relative');
    const viewport = await scroller(page).boundingBox();
    const pinnedBox = await pinned.boundingBox();
    const nextBox = await next.boundingBox();
    expect((nextBox?.y ?? 0) - (viewport?.y ?? 0)).toBeCloseTo(30, 0);
    expect((nextBox?.y ?? 0) - ((pinnedBox?.y ?? 0) + (pinnedBox?.height ?? 0))).toBeCloseTo(8, 0);
    // Pushed above its resting place, 8px under the top.
    expect((pinnedBox?.y ?? 0) - (viewport?.y ?? 0)).toBeLessThan(8);
  });

  test('the scrim behind the pinned prompt fades in over 40px', async ({ page }) => {
    await openEditor(page);
    // The prompt pins when its top reaches 8px. 20px further is half the ramp; 60px is past it.
    await scrollPromptTo(page, 4, 8 - 20);
    await expect.poll(() => stuckValue(page, 4)).toBe('0.5');
    await scrollPromptTo(page, 4, 8 - 60);
    await expect.poll(() => stuckValue(page, 4)).toBe('1');
  });

  test('a prompt that has not been passed is not pinned', async ({ page }) => {
    await openEditor(page);
    await scrollPromptTo(page, 4, 40);
    await expect(prompts(page).nth(3)).toHaveAttribute('data-stuck');
    await expect(prompts(page).nth(4)).not.toHaveAttribute('data-stuck');
  });

  test('at the very top the first prompt rests at the pin line with no scrim', async ({ page }) => {
    await openEditor(page);
    await scroller(page).evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(log(page).locator('article[data-stuck]')).toHaveCount(1);
    await expect.poll(() => stuckValue(page, 0)).toBe('0');
  });

  test('offers a way back to the end once scrolled away', async ({ page }) => {
    await openEditor(page);
    const toEnd = page.getByRole('button', { name: 'Scroll to bottom' });
    await expect(toEnd).toHaveCSS('opacity', '0');
    await scroller(page).evaluate((element) => {
      element.scrollTop = 200;
    });
    await expect(toEnd).toHaveCSS('opacity', '1');
    await toEnd.click();
    await expect
      .poll(async () => {
        const { top, end } = await scrollState(page);
        return end - top;
      })
      .toBeLessThan(2);
  });
});

test.describe('composer', () => {
  test('Send is unavailable until something is typed', async ({ page }) => {
    await openEditor(page);
    const send = page.getByRole('button', { name: 'Send' });
    await expect(send).toHaveAttribute('aria-disabled', 'true');
    await field(page).fill('Make the header sticky.');
    await expect(send).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('Enter appends the message, clears the field and follows the end', async ({ page }) => {
    await openEditor(page);
    await expect(prompts(page)).toHaveCount(8);
    await field(page).fill('Make the header sticky.');
    await field(page).press('Enter');

    await expect(prompts(page)).toHaveCount(9);
    await expect(prompts(page).last()).toContainText('Make the header sticky.');
    await expect(field(page)).toHaveValue('');
    await expect(prompts(page).last()).toBeInViewport();
    const { top, end } = await scrollState(page);
    expect(end - top).toBeLessThan(2);
  });

  test('Shift+Enter starts a new line', async ({ page }) => {
    await openEditor(page);
    await field(page).pressSequentially('one');
    await field(page).press('Shift+Enter');
    await field(page).pressSequentially('two');
    await expect(field(page)).toHaveValue('one\ntwo');
    await expect(prompts(page)).toHaveCount(8);
  });

  test('a sent message is gone after a reload: the mock lives in the page', async ({ page }) => {
    await openEditor(page);
    await field(page).fill('Temporary.');
    await field(page).press('Enter');
    await expect(prompts(page)).toHaveCount(9);
    await openEditor(page);
    await expect(prompts(page)).toHaveCount(8);
  });

  test('New chat empties the conversation', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'New chat' }).click();
    await expect(log(page).getByRole('article')).toHaveCount(0);
    await expect(log(page)).toContainText('Ask for a change to get started.');
  });
});

test.describe('model and usage', () => {
  test('the model menu chooses a model and effort', async ({ page }) => {
    await openEditor(page);
    const trigger = chat(page).getByRole('button', { name: /^Model:/ });
    await expect(trigger).toHaveText('Sonnet Medium');

    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Model: Sonnet Medium' });
    await expect(menu).toBeVisible();
    // Above its button, like every menu in the composer.
    const menuBox = await menu.boundingBox();
    const triggerBox = await trigger.boundingBox();
    expect((menuBox?.y ?? 0) + (menuBox?.height ?? 0)).toBeLessThanOrEqual(
      (triggerBox?.y ?? 0) + 1,
    );

    await menu.getByRole('menuitem', { name: 'Opus' }).hover();
    await page.getByRole('menuitemradio', { name: 'High' }).click();
    await expect(trigger).toHaveText('Opus High');
  });

  test('the usage meter opens a dialog with the numbers', async ({ page }) => {
    await openEditor(page);
    const trigger = page.getByRole('button', { name: 'Context and plan usage' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Context and plan usage' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Context window');
    await expect(dialog).toContainText('40% used · 81k of 200k tokens');
    await expect(dialog).toHaveCSS('width', '218px');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the usage dialog closes on a press outside it', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Context and plan usage' }).click();
    const dialog = page.getByRole('dialog', { name: 'Context and plan usage' });
    await expect(dialog).toBeVisible();
    await page.mouse.click(700, 300);
    await expect(dialog).toBeHidden();
  });
});
