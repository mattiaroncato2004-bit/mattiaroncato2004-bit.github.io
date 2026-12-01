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

for (const [w, h] of [[1440, 810], [1280, 720], [390, 844]]) test.describe(`opening line ${w}x${h}`, () => {
  test.use({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760 });
  test('the one-line pitch sits clear of the portrait and of the name', async ({ page }) => {
    await page.goto('/'); await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
    const m = await page.evaluate(() => {
      const r = s => { const e = document.querySelector(s), g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
      return { line: r('.hero-line'), name: r('.hero-name'), box: JSON.parse(document.getElementById('stage').dataset.box) };
    });
    expect(m.line.bottom).toBeLessThanOrEqual(m.name.top - 8);
    if (w >= 760) expect(m.line.right).toBeLessThanOrEqual(m.box.x - 16);
    else expect(m.line.top).toBeGreaterThan(m.box.y + m.box.h + 120);   // under the portrait and its threads
  });
});
