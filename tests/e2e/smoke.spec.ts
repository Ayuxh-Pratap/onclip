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
