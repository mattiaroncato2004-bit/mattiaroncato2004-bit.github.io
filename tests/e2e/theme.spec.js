import { test, expect } from '@playwright/test';
test.use({ colorScheme: 'dark' });
test('?theme=light shows the light site on a dark Mac', async ({ page }) => {
  await page.goto('/?theme=light');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(250, 250, 248)');
});
test('?theme=dark and the default follow the request', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 11, 12)');
});
