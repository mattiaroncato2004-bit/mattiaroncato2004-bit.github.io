import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
// synthetic swipe: touchstart, then moves of 20px every 16ms (timestamps come from the events)
async function swipe(page, dy = -24, moves = 12) {
  await page.evaluate(async ([dy, moves]) => {
    const mk = y => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: y });
    let y = 600; window.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(y)], cancelable: true }));
    for (let i = 0; i < moves; i++) { y += dy; window.dispatchEvent(new TouchEvent('touchmove', { touches: [mk(y)], cancelable: true })); await new Promise(r => setTimeout(r, 16)); }
    window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true }));
  }, [dy, moves]);
  await page.waitForTimeout(450);
}
// arrive at the method section by scrolling in small steps, as a finger would
async function arriveAtMethod(page) {
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  for (let y = top - 300; y <= top + 40; y += 40) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(500);
  return top;
}

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('no sideways scroll, one swipe = one step, then the page goes on', async ({ page }) => {
    await page.goto('/'); await ready(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const top = await arriveAtMethod(page);
    await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
    await swipe(page);
    await expect(page.locator('#q-name')).toHaveText('Step 2 · Diagnose the barrier');
    for (let i = 0; i < 5; i++) await swipe(page);
    await expect(page.locator('#loop-note')).toContainText('Observed behavior');
    await page.evaluate(() => document.getElementById('contact').scrollIntoView());
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top)).toBeLessThan(844);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('nothing pins, everything is drawn and readable', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await expect(page.locator('#v-say')).toHaveText('+0.66');
    await expect(page.locator('#v-do')).toHaveText('+0.36');
    const top = await arriveAtMethod(page);
    await page.evaluate(y => window.scrollTo(0, y + 300), top);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(top + 250);
    await expect(page.locator('.method-list li')).toHaveCount(6);
    for (const li of await page.locator('.method-list li').all()) await expect(li).toBeVisible();
  });
});

test.describe('dark', () => {
  test.use({ colorScheme: 'dark' });
  test('dark background', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 11, 12)');
  });
});

test('meta, preview image and favicon', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator('link[rel="icon"]')).toHaveCount(1);
  expect(existsSync('assets/og.png') && existsSync('assets/favicon.svg')).toBe(true);
});
