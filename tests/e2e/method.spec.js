import { test, expect } from '@playwright/test';

const gesture = async (page, n = 60, dy = 40) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(16); } await page.waitForTimeout(450); };

test('the ring turns one step per gesture, closes the loop, then the page moves on', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  await page.evaluate(y => window.scrollTo(0, y), top - 400);
  await page.waitForTimeout(800);
  await page.mouse.move(700, 450);

  await gesture(page, 40, 40);                    // scrolls into the section: it pins at step 1
  await page.waitForTimeout(600);
  expect(Math.abs(await page.evaluate(() => scrollY) - top)).toBeLessThan(4);
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');

  await gesture(page);                            // one long flick
  await expect(page.locator('#q-name')).toHaveText('Step 2 · Diagnose the barrier');
  await expect(page.locator('#q-text .kw-mark')).toHaveText('stops');

  for (let i = 0; i < 4; i++) await gesture(page);
  await expect(page.locator('#q-name')).toHaveText('Step 6 · Quantify, then qualify');
  expect(Math.abs(await page.evaluate(() => scrollY) - top)).toBeLessThan(4);

  await gesture(page);                            // closes the loop
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
  await expect(page.locator('#loop-note')).toContainText('Observed behavior from Step 6');

  await gesture(page, 60, 60);                    // the page moves on to Work
  await page.waitForTimeout(800);
  const workTop = await page.evaluate(() => document.getElementById('work').getBoundingClientRect().top);
  expect(workTop).toBeLessThan(await page.evaluate(() => innerHeight));
});

test('jumping with the menu past the method does not get stuck on the ring', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  await page.click('nav a[href="#contact"]');
  await page.waitForTimeout(1200);
  const top = await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top);
  expect(top).toBeLessThan(await page.evaluate(() => innerHeight * 0.5));
  await page.click('nav a[href="#method"]');
  await page.waitForTimeout(1200);
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
  expect(Math.abs(await page.evaluate(() => document.getElementById('method').getBoundingClientRect().top))).toBeLessThan(4);
});

test('the menu works while the ring is pinned', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  for (let y = top - 300; y <= top + 40; y += 40) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(500);
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
  expect(Math.abs(await page.evaluate(() => scrollY) - top)).toBeLessThan(4);
  await page.click('nav a[href="#contact"]');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top)).toBeLessThan(450);
  await page.click('nav a[href="#experiment"]');          // lands on the finished experiment, not mid-flight
  await page.waitForTimeout(1500);
  await expect(page.locator('#v-say')).toHaveText('+0.66');
});
