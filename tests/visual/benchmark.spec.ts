import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { MAX_DIFFERENT, SIZES, THRESHOLD } from './tolerance';

const BENCHMARK = join(__dirname, 'benchmark');

// Set aside, not replaced: the benchmark is Onlook's frame canvas, and the editor at / is now the
// onclip video editor (player and timeline). New benchmarks are captured from the new UI once the
// person has approved it by eye (docs/decisions.md). The files in benchmark/ stay as they are.
test.skip(
  true,
  'The Onlook benchmark no longer describes this screen; awaiting approved captures.',
);

/**
 * A screenshot of a page that has stopped changing: entrances are over and the transcript has
 * come to rest. Taken again until two in a row are identical.
 */
async function settledScreenshot(page: Page): Promise<Buffer> {
  let previous = await page.screenshot();
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await page.waitForTimeout(100);
    const next = await page.screenshot();
    if (next.equals(previous)) return next;
    previous = next;
  }
  throw new Error('The page never stopped changing.');
}

for (const size of SIZES) {
  test(`matches the benchmark at ${size.width}x${size.height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/');
    await expect(page.getByRole('group', { name: 'Canvas' })).toHaveAttribute('data-placed', '');
    await page.evaluate(() => document.fonts.ready);
    // The transcript has opened at its end and its pinned prompt has been placed.
    await expect(page.locator('article[data-stuck]')).toHaveCount(1);

    if (size.name === 'desktop') {
      // The desktop benchmark was captured with the pointer resting on Help, its tooltip open.
      await page.getByRole('button', { name: 'Help' }).hover();
      await expect(page.getByRole('tooltip').filter({ hasText: 'Help' })).toBeVisible();
    }
    const actual = PNG.sync.read(await settledScreenshot(page));
    const expected = PNG.sync.read(readFileSync(join(BENCHMARK, `${size.name}.png`)));
    expect([actual.width, actual.height]).toEqual([expected.width, expected.height]);

    const diff = new PNG({ width: size.width, height: size.height });
    const different = pixelmatch(expected.data, actual.data, diff.data, size.width, size.height, {
      threshold: THRESHOLD,
    });
    const share = different / (size.width * size.height);

    await testInfo.attach(`${size.name}-actual.png`, {
      body: PNG.sync.write(actual),
      contentType: 'image/png',
    });
    await testInfo.attach(`${size.name}-diff.png`, {
      body: PNG.sync.write(diff),
      contentType: 'image/png',
    });
    testInfo.annotations.push({
      type: 'difference',
      description: `${(share * 100).toFixed(3)}% of pixels (limit ${MAX_DIFFERENT * 100}%)`,
    });
    expect(share, `${different} pixels differ from ${size.name}.png`).toBeLessThanOrEqual(
      MAX_DIFFERENT,
    );
  });
}

test('the comparison can fail: a visibly different page is over the limit', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Canvas' })).toHaveAttribute('data-placed', '');
  // Preview hides both panels: a real, user-reachable state that is not the benchmark.
  await page.keyboard.press('p');
  await expect(page.getByRole('complementary', { name: 'Chat' })).toBeHidden();

  const actual = PNG.sync.read(await page.screenshot());
  const expected = PNG.sync.read(readFileSync(join(BENCHMARK, 'desktop.png')));
  const different = pixelmatch(expected.data, actual.data, undefined, 1440, 900, {
    threshold: THRESHOLD,
  });
  expect(different / (1440 * 900)).toBeGreaterThan(MAX_DIFFERENT * 10);
});
