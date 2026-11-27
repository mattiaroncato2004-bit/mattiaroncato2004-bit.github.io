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

test('Plico is animated: the documents leave the pile and go into the vault', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  // scroll so that the sketch progress p is a given value (p = (innerHeight - top) / (0.85 innerHeight))
  const at = async p => {
    await page.evaluate(p => { const c = document.getElementById('sk-plico'); const top = c.getBoundingClientRect().top + scrollY; window.scrollTo(0, top - innerHeight * (1 - 0.85 * p)); }, p);
    await page.waitForTimeout(900);
    const r = await page.locator('#sk-plico').boundingBox(), k = r.width / 800;
    return inkCount(page, '#sk-plico', { x: r.x + 95 * k, y: r.y + 215 * k, w: 130 * k, h: 130 * k });  // the pile of client documents
  };
  const full = await at(0.33), empty = await at(1);
  expect(full).toBeGreaterThan(300);
  expect(empty).toBeLessThan(full * 0.5);
});
