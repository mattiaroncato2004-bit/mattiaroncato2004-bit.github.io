import { test, expect } from '@playwright/test';
import { inkCount } from './_canvas.js';

for (const [item, canvas] of [['w-plico', 'sk-plico'], ['w-mantide', 'sk-mantide']]) {
  test(`${item}: the sketch draws when the work is on screen, one coloured key phrase`, async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
    await page.evaluate(id => { const el = document.getElementById(id); window.scrollTo(0, el.offsetTop + el.closest('section').offsetTop - 80); }, item);
    await page.waitForTimeout(2500);
    const r = await page.locator(`#${canvas}`).boundingBox();
    expect(await inkCount(page, `#${canvas}`, { x: r.x, y: r.y, w: r.width, h: r.height })).toBeGreaterThan(1500);
    await expect(page.locator(`#${item} .kw`)).toHaveCount(1);
    await expect(page.locator(`#${item} .kw svg path`)).toHaveCount(1);
  });
}
