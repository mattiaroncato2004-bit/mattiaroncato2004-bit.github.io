import { test, expect } from '@playwright/test';

const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
// a trackpad flick: deltas rise, then momentum decays for about a second



test('the stage bitmap matches its box', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const [bw, bh, rw, rh, dpr] = await page.evaluate(() => { const c = document.getElementById('stage'), r = c.getBoundingClientRect(); return [c.width, c.height, r.width, r.height, Math.min(2, devicePixelRatio)]; });
  expect(Math.abs(bw / dpr - rw)).toBeLessThan(1); expect(Math.abs(bh / dpr - rh)).toBeLessThan(1);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the numbers are visible', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await page.evaluate(() => document.getElementById('experiment').scrollIntoView());
    await page.waitForTimeout(400);
    expect(await page.locator('.exp-readout').evaluate(el => +getComputedStyle(el).opacity)).toBe(1);
  });
});
test.describe('reduced motion on a phone', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('the ring does not cover the list of steps', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await expect(page.locator('#ring')).toBeHidden();
    await expect(page.locator('.method-list li').first()).toBeVisible();
  });
});
