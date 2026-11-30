import { expect, test } from '@playwright/test';

test('the app serves the editor with its theme applied', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');

  await expect(page.getByRole('main')).toBeVisible();
  // The ground colour and type come from DESIGN.md through tokens.css.
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(38, 38, 38)');
  await expect(page.locator('body')).toHaveCSS('font-size', '13px');
  await expect(page.locator('body')).toHaveCSS('font-family', /Inter Variable/);
  expect(errors).toEqual([]);
});

test('the page carries the onclip brand: title and favicon', async ({ page, request }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('onclip');
  const icon = page.locator('link[rel="icon"][type="image/svg+xml"]');
  await expect(icon).toHaveCount(1);
  const href = await icon.getAttribute('href');
  expect(href).toBeTruthy();
  const response = await request.get(href ?? '');
  expect(response.ok()).toBe(true);
  const svg = await response.text();
  // The play-clip mark: the triangle in the brand teal, cut by a masked slice.
  expect(svg).toContain('#00deba');
  expect(svg).toContain('<mask');
});

test('the brand assets are served for use outside the app', async ({ request }) => {
  for (const path of [
    '/brand/onclip-mark.svg',
    '/brand/onclip-wordmark.svg',
    '/brand/onclip-wordmark-light.svg',
  ]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    expect(response.headers()['content-type'], path).toContain('image/svg+xml');
  }
});

test('the production build carries no part of Agentation, the development toolbar', async ({
  page,
  request,
}) => {
  const scripts: string[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.url());
  });
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await page.waitForLoadState('networkidle');
  for (const url of scripts) {
    const body = await (await request.get(url)).text();
    expect(body, url).not.toContain('agentation');
  }
  expect(await page.content()).not.toContain('agentation');
});
