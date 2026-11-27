import { test, expect } from '@playwright/test';
import { inkCount } from './_canvas.js';

const expEnd = page => page.evaluate(() => { const e = document.getElementById('experiment'); return e.offsetTop + e.offsetHeight - innerHeight; });
const scrollTo = (page, y) => page.evaluate(y => window.scrollTo(0, y), y);

test('the portrait becomes the experiment, and comes back', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const box = JSON.parse(await page.locator('#stage').getAttribute('data-box'));
  const side = { x: box.x + box.w + 30, y: 120, w: 1440 - (box.x + box.w + 30) - 260, h: 700 };
  const portrait0 = await inkCount(page, '#stage', box), side0 = await inkCount(page, '#stage', side);

  await scrollTo(page, await expEnd(page));
  await page.waitForTimeout(1800);
  await expect(page.locator('#v-say')).toHaveText('+0.66');
  await expect(page.locator('#v-do')).toHaveText('+0.36');
  expect(await inkCount(page, '#stage', side)).toBeGreaterThan(side0 + 200);

  await scrollTo(page, 0);
  await page.waitForTimeout(1800);
  const portrait1 = await inkCount(page, '#stage', box);
  expect(Math.abs(portrait1 - portrait0) / portrait0).toBeLessThan(0.05);
  expect(await inkCount(page, '#stage', side)).toBeLessThan(side0 + 50);
});

test('halfway the numbers are on their way', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  await scrollTo(page, (await expEnd(page)) * 0.3);
  await page.waitForTimeout(1500);
  await expect(page.locator('#v-say')).toHaveText('+0.00');
});
