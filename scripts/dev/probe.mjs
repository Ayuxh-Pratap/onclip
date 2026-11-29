// Development aid: loads the running app in headless Chromium and evaluates a snippet.
// usage: node scripts/dev/probe.mjs <url> <width> <height> <file.js>
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const [url, width, height, file] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
page.on('console', (message) => console.log(`[${message.type()}]`, message.text()));
page.on('pageerror', (error) => console.log('[pageerror]', error.message));
await page.goto(url, { waitUntil: 'networkidle' });
const run = new Function('page', `return (async () => { ${readFileSync(file, 'utf8')} })()`);
console.log(JSON.stringify(await run(page), null, 1));
await browser.close();
