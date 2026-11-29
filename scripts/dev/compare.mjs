// Development aid: screenshots the running app at a benchmark size and reports how far it is
// from the benchmark. usage: node scripts/dev/compare.mjs <url> <desktop|laptop|wide> <outDir> [hoverSelector]
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const SIZES = { laptop: [1280, 720], desktop: [1440, 900], wide: [1920, 1080] };
const [url, name, outDir, hover] = process.argv.slice(2);
const [width, height] = SIZES[name];
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
if (hover) {
  await page.hover(hover);
  await page.waitForTimeout(700);
}
await page.waitForTimeout(600);
const shot = await page.screenshot();
await browser.close();

const actual = PNG.sync.read(shot);
const expected = PNG.sync.read(readFileSync(`tests/visual/benchmark/${name}.png`));
const diff = new PNG({ width, height });
const count = pixelmatch(expected.data, actual.data, diff.data, width, height, { threshold: 0.1 });
writeFileSync(join(outDir, `${name}.actual.png`), shot);
writeFileSync(join(outDir, `${name}.diff.png`), PNG.sync.write(diff));

// Where the differences are, on a coarse grid, so they can be found without opening the image.
const cell = 80;
const rows = [];
for (let gy = 0; gy < height; gy += cell) {
  let row = '';
  for (let gx = 0; gx < width; gx += cell) {
    let n = 0;
    for (let y = gy; y < Math.min(gy + cell, height); y += 1) {
      for (let x = gx; x < Math.min(gx + cell, width); x += 1) {
        const i = (y * width + x) * 4;
        if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) n += 1;
      }
    }
    const share = n / (cell * cell);
    row += share === 0 ? '.' : share < 0.01 ? ':' : share < 0.05 ? 'o' : share < 0.2 ? 'O' : '#';
  }
  rows.push(row);
}
console.log(`${name}: ${count} px differ (${((count / (width * height)) * 100).toFixed(3)}%)`);
console.log(rows.join('\n'));
