import { test, expect } from '@playwright/test';

test('loads clean, sections and nav', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  await page.goto('/');
  for (const id of ['hero', 'experiment', 'method', 'work', 'about', 'contact']) {
    const el = page.locator(`#${id}`);
    await el.scrollIntoViewIfNeeded();
    await expect(el).toBeVisible();
  }
  for (const href of ['#experiment', '#method', '#work', '#contact'])
    await expect(page.locator(`nav a[href="${href}"]`)).toHaveCount(1);
  expect(errors).toEqual([]);
});
