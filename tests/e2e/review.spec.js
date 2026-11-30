import { test, expect } from '@playwright/test';

const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
async function pin(page) {
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  for (let y = top - 300; y <= top + 40; y += 40) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(700);
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
  return top;
}
// a trackpad flick: deltas rise, then momentum decays for about a second
// dispatched inside the page every 16 ms, so a busy test browser cannot stretch it into two gestures
async function flick(page) {
  const ds = [8, 20, 40, 60]; for (let d = 60; d > 1; d *= 0.93) ds.push(d);
  await page.evaluate(ds => new Promise(res => {
    let i = 0; const id = setInterval(() => { dispatchEvent(new WheelEvent('wheel', { deltaY: ds[i], cancelable: true, bubbles: true })); if (++i >= ds.length) { clearInterval(id); setTimeout(res, 400); } }, 16);
  }), ds);
}

test('while pinned, End and a scrollbar drag leave the ring', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const top = await pin(page);
  await page.evaluate(y => window.scrollTo(0, y + 1500), top);      // what dragging the scrollbar does
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(top + 1000);
  await pin(page);
  await page.keyboard.press('End');
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top)).toBeLessThan(await page.evaluate(() => innerHeight));
});

test('closing the loop with a flick keeps the page on the ring, the next gesture moves on', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.mouse.move(700, 450);
  const top = await pin(page);
  for (let i = 0; i < 5; i++) await flick(page);
  await expect(page.locator('#q-name')).toHaveText('Step 6 · Quantify, then qualify');
  await flick(page);                                                 // closes the loop
  await page.waitForTimeout(500);
  expect(Math.abs(await page.evaluate(() => scrollY) - top)).toBeLessThan(4);
  await expect(page.locator('#loop-note')).toBeVisible();
  expect(await page.locator('#loop-note').evaluate(el => +getComputedStyle(el).opacity)).toBeGreaterThan(0.5);
  await flick(page);                                                 // now the page moves on
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(top + 50);
});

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
