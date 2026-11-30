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

test('the gap is drawn: what people said they would do, carried down onto what they did, the missing part in red', async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  await page.evaluate(() => { const e = document.getElementById('experiment'); window.scrollTo(0, e.offsetTop + e.offsetHeight - innerHeight - 2); });
  await page.waitForTimeout(1200);
  const px = await page.evaluate(() => {
    const c = document.getElementById('stage'), g = JSON.parse(c.dataset.gap), k = c.width / c.getBoundingClientRect().width;
    const d = c.getContext('2d').getImageData(Math.round((g.xDo + g.xSay) / 2 * k), Math.round(g.y * k) - 3, 1, 7).data;
    let best = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 1] > best[0] - best[1]) best = [d[i], d[i + 1], d[i + 2]];
    return { best, len: g.xSay - g.xDo };
  });
  expect(px.len).toBeGreaterThan(40);                       // the gap is wide enough to see
  expect(px.best[0] - px.best[1]).toBeGreaterThan(60);       // and it is red
});
