import { test, expect } from '@playwright/test';
import { inkCount } from './_canvas.js';

test('the portrait is drawn with beads', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  await page.waitForTimeout(800);
  const box = JSON.parse(await page.locator('#stage').getAttribute('data-box'));
  const ink = await inkCount(page, '#stage', box);
  expect(ink).toBeGreaterThan(box.w * box.h * 0.05);
});

test('the cursor pushes beads away', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  const box = JSON.parse(await page.locator('#stage').getAttribute('data-box'));
  const spot = { x: box.x + box.w * 0.5, y: box.y + box.h * 0.86, r: 12 };
  await page.mouse.move(5, 5);
  await page.waitForTimeout(800);
  const before = await inkCount(page, '#stage', spot);
  await page.mouse.move(spot.x, spot.y, { steps: 4 });
  await page.waitForTimeout(400);
  const after = await inkCount(page, '#stage', spot);
  expect(before).toBeGreaterThan(50);
  expect(after).toBeLessThan(before * 0.7);
});
