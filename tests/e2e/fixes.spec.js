import { test, expect } from '@playwright/test';

const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box);
async function pin(page) {
  const top = await page.evaluate(() => document.getElementById('method').offsetTop);
  for (let y = top - 300; y <= top + 40; y += 40) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(700);
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
  return top;
}

test('leaving the experiment, the drawing scrolls away with its labels', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const end = await page.evaluate(() => { const e = document.getElementById('experiment'); return e.offsetTop + e.offsetHeight - innerHeight; });
  await page.evaluate(y => window.scrollTo(0, y), end + 200);
  await page.waitForTimeout(300);
  const [stageTop, stickyTop] = await page.evaluate(() => [document.getElementById('stage').getBoundingClientRect().top, document.querySelector('.exp-sticky').getBoundingClientRect().top]);
  expect(Math.abs(stageTop - stickyTop)).toBeLessThan(3);
});

test('Shift+Space turns the ring back', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await pin(page);
  await page.keyboard.press('Space');
  await expect(page.locator('#q-name')).toHaveText('Step 2 · Diagnose the barrier');
  await page.waitForTimeout(300);
  await page.keyboard.press('Shift+Space');
  await expect(page.locator('#q-name')).toHaveText('Step 1 · Frame the question');
});

// synthetic touches: one finger, vertical or horizontal
const touch = (page, type, x, y) => page.evaluate(([type, x, y]) => {
  const t = new Touch({ identifier: 1, target: document.body, clientX: x, clientY: y });
  const e = new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], cancelable: true, bubbles: true });
  document.body.dispatchEvent(e);
  return e.defaultPrevented;
}, [type, x, y]);

test.describe('touch', () => {
  test.use({ hasTouch: true });

  test('a new touch is a new gesture, even right after the last one', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await pin(page);
    for (const step of ['Step 2 · Diagnose the barrier', 'Step 3 · Position the offer']) {
      await touch(page, 'touchstart', 200, 500);
      for (let i = 1; i <= 6; i++) await touch(page, 'touchmove', 200, 500 - i * 15);
      await touch(page, 'touchend', 200, 410);
      await expect(page.locator('#q-name')).toHaveText(step);
    }
  });

  test('a sideways swipe is left to the browser while pinned', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await pin(page);
    await touch(page, 'touchstart', 300, 400);
    expect(await touch(page, 'touchmove', 240, 402)).toBe(false);
    await touch(page, 'touchend', 240, 402);
    await touch(page, 'touchstart', 300, 400);
    expect(await touch(page, 'touchmove', 302, 340)).toBe(true);
  });
});

test('the six steps are in the page for screen readers, canvases are images', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const items = await page.evaluate(() => [...document.querySelectorAll('.method-list li')].filter(li => li.getClientRects().length > 0).length);
  expect(items).toBe(6);
  for (const id of ['stage', 'ring', 'sk-plico', 'sk-mantide']) {
    await expect(page.locator(`#${id}`)).toHaveAttribute('role', 'img');
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-label', /.+/);
  }
});

test('if the portrait fails to load, the ring and the work still work', async ({ page }) => {
  await page.route('**/assets/portrait.jpg', r => r.abort());
  await page.goto('/');
  await page.waitForTimeout(500);
  await pin(page);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#q-name')).toHaveText('Step 2 · Diagnose the barrier');
});

test('no request fails', async ({ page }) => {
  const bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', r => bad.push(`failed ${r.url()}`));
  await page.goto('/'); await ready(page);
  await page.waitForTimeout(500);
  expect(bad).toEqual([]);
});

for (const [w, h] of [[375, 667], [390, 664], [430, 932]]) test.describe(`phone ${w}x${h}`, () => {
  test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  test('the experiment fits between the statement and the source, nothing overlaps', async ({ page }) => {
    await page.goto('/'); await ready(page);
    await page.evaluate(() => { const e = document.getElementById('experiment'); window.scrollTo(0, e.offsetTop + e.offsetHeight - innerHeight); });
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const r = s => document.querySelector(s).getBoundingClientRect();
      return { statement: r('.exp-text .statement').bottom, source: r('.exp-source').top, say: r('.readout[data-band="0"]'), dO: r('.readout[data-band="1"]'), bands: JSON.parse(document.getElementById('stage').dataset.bands) };
    });
    const below = b => b.base + 0.32 * b.h;           // lowest construction line of a band
    expect(m.say.top).toBeGreaterThanOrEqual(m.statement + 4);
    expect(m.say.bottom).toBeLessThanOrEqual(m.bands[0].base - m.bands[0].h * 1.05);
    expect(m.dO.top).toBeGreaterThanOrEqual(below(m.bands[0]));
    expect(m.dO.bottom).toBeLessThanOrEqual(m.bands[1].base - m.bands[1].h * 1.05);
    expect(below(m.bands[1])).toBeLessThanOrEqual(m.source - 4);
  });
});
