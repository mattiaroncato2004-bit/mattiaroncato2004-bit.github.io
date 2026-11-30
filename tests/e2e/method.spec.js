import { test, expect } from '@playwright/test';

// The method section follows the page's own scroll: it stays on screen for a stretch of the page and the ring
// turns with it, one step every stretch, then the loop closes and the page moves on. However the person
// scrolls (slow, fast, without stopping, with pauses, anywhere on the screen), it behaves the same.

const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
const STEP_NAMES = ['Frame the question', 'Diagnose the barrier', 'Position the offer', 'Map the path', 'Test before and while building', 'Quantify, then qualify'];
// the scroll position where step k (0..6, 6 = the loop closed) rests
const stepY = (page, k) => page.evaluate(k => { const s = document.getElementById('method'); return s.offsetTop + k / 6.5 * (s.offsetHeight - innerHeight); }, k);
const stepNow = page => page.evaluate(() => document.getElementById('q-name').textContent.replace(/^Step (\d).*/, '$1') - 1);
// wheel events dispatched inside the page every 16 ms, like a trackpad or a wheel turned without stopping
const wheel = (page, n, dy, every = 16) => page.evaluate(([n, dy, every]) => new Promise(res => {
  let i = 0; const id = setInterval(() => { dispatchEvent(new WheelEvent('wheel', { deltaY: dy, cancelable: true, bubbles: true })); if (++i >= n) { clearInterval(id); res(); } }, every);
}), [n, dy, every]);
async function before(page) {
  await page.goto('/'); await ready(page);
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  await page.evaluate(y => window.scrollTo(0, y), top - 300); await page.waitForTimeout(600);
  return top;
}

test('scrolling without stopping at a steady pace walks through the six steps in order, closes the loop and moves on', async ({ page }) => {
  await before(page);
  // record the step shown, from inside the page, every 50 ms while the wheel turns
  await page.evaluate(() => { window.__seen = []; window.__watch = setInterval(() => { const s = +document.getElementById('q-name').textContent.replace(/^Step (\d).*/, '$1') - 1; if (window.__seen.at(-1) !== s) window.__seen.push(s); }, 50); });
  await wheel(page, 420, 22);                         // about 9000 px, one continuous scroll
  await page.waitForTimeout(1200);
  const seen = await page.evaluate(() => { clearInterval(window.__watch); return window.__seen; });
  for (const s of [0, 1, 2, 3, 4, 5]) expect(seen).toContain(s);
  // in order: every change is one step forward, or the loop closing from 6 back to 1
  for (let i = 1; i < seen.length; i++) expect(seen[i] === seen[i - 1] + 1 || (seen[i] === 0 && seen[i - 1] === 5)).toBe(true);
  expect(await page.evaluate(() => document.getElementById('work').getBoundingClientRect().top)).toBeLessThan(await page.evaluate(() => innerHeight));
});

test('a fast flick goes through quickly and ends past the section, never stuck', async ({ page }) => {
  await before(page);
  await wheel(page, 120, 160);                        // a hard, fast scroll
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => document.getElementById('method').getBoundingClientRect().bottom)).toBeLessThan(await page.evaluate(() => innerHeight + 2));
});

test('stopping between two steps settles on the nearest one, with its question', async ({ page }) => {
  await before(page);
  await page.evaluate(y => window.scrollTo(0, y), await stepY(page, 2.35));
  await page.waitForTimeout(1600);
  expect(Math.abs(await page.evaluate(() => scrollY) - await stepY(page, 2))).toBeLessThan(6);
  await expect(page.locator('#q-name')).toHaveText(`Step 3 · ${STEP_NAMES[2]}`);
});

test('the pointer can be anywhere: over the ring or over the text, the same scroll turns the ring the same way', async ({ page }) => {
  const top = await before(page);
  const moved = [];
  for (const [x, y] of [[1000, 420], [180, 420]]) {
    await page.evaluate(y => window.scrollTo(0, y), top + 4); await page.waitForTimeout(900);
    await page.mouse.move(x, y);
    const y0 = await page.evaluate(() => scrollY);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(30); }
    await page.waitForTimeout(400);
    moved.push(await page.evaluate(() => scrollY) - y0);
  }
  expect(moved[0]).toBeGreaterThan(200);
  expect(Math.abs(moved[0] - moved[1])).toBeLessThan(80);
});

test('scrolling back up goes back through the steps', async ({ page }) => {
  await before(page);
  await page.evaluate(y => window.scrollTo(0, y), await stepY(page, 4)); await page.waitForTimeout(1200);
  await expect(page.locator('#q-name')).toHaveText(`Step 5 · ${STEP_NAMES[4]}`);
  await page.evaluate(y => window.scrollTo(0, y), await stepY(page, 1)); await page.waitForTimeout(1200);
  await expect(page.locator('#q-name')).toHaveText(`Step 2 · ${STEP_NAMES[1]}`);
});

test('the loop closes after step 6: the note appears and the ring is back on step 1', async ({ page }) => {
  await before(page);
  await page.evaluate(y => window.scrollTo(0, y), await stepY(page, 6.2)); await page.waitForTimeout(1200);
  await expect(page.locator('#loop-note')).toContainText('Observed behavior from Step 6');
  await expect(page.locator('#q-name')).toHaveText(`Step 1 · ${STEP_NAMES[0]}`);
});

test('the menu: Paper lands on step 1, Contact and Experiments go where they say', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.click('nav a[href="#method"]'); await page.waitForTimeout(1300);
  await expect(page.locator('#q-name')).toHaveText(`Step 1 · ${STEP_NAMES[0]}`);
  expect(Math.abs(await page.evaluate(() => document.getElementById('method').getBoundingClientRect().top))).toBeLessThan(4);
  await page.click('nav a[href="#contact"]'); await page.waitForTimeout(1300);
  expect(await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top)).toBeLessThan(450);
  await page.click('nav a[href="#experiment"]'); await page.waitForTimeout(1300);
  const ex = await page.evaluate(() => { const e = document.getElementById('experiment'); return { y: scrollY, end: e.offsetTop + e.offsetHeight - innerHeight }; });
  expect(Math.abs(ex.y - ex.end)).toBeLessThan(4);
});

test('the keyboard pages through the steps', async ({ page }) => {
  const top = await before(page);
  await page.evaluate(y => window.scrollTo(0, y), top + 2); await page.waitForTimeout(900);
  await page.keyboard.press('PageDown'); await page.waitForTimeout(1500);
  expect(await stepNow(page)).toBeGreaterThan(0);
});

test('while it settles, the person wins: a scroll during the settling is never pulled back', async ({ page }) => {
  await before(page);
  await page.evaluate(y => window.scrollTo(0, y), await stepY(page, 2.4));
  await page.waitForTimeout(420);                          // the settling has just started
  const y = await stepY(page, 3.7);
  await page.evaluate(y => window.scrollTo(0, y), y);      // a finger or the scrollbar moves the page
  await page.waitForTimeout(150);
  expect(Math.abs(await page.evaluate(() => scrollY) - y)).toBeLessThan(30);
  await page.waitForTimeout(1500);                         // then it settles on the step nearest to where it was left
  expect(Math.abs(await page.evaluate(() => scrollY) - await stepY(page, 4))).toBeLessThan(6);
});
