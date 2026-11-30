import { test, expect } from '@playwright/test';

// Small things from nature across the page, on one transparent layer: they never take a click and never sit on text.
const ready = page => page.waitForFunction(() => document.querySelector('#stage')?.dataset.box && document.getElementById('nature')?.dataset.zones);
const zones = page => page.evaluate(() => JSON.parse(document.getElementById('nature').dataset.zones));
const overlaps = (a, b) => a.x < b.right && a.x + a.w > b.left && a.y < b.bottom && a.y + a.h > b.top;

test('the nature layer sits over the page but never takes a click; only leaves fall, no birds', async ({ page }) => {
  await page.goto('/'); await ready(page);
  expect((await zones(page)).every(z => z.kind === 'leaf')).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('nature')).pointerEvents)).toBe('none');
  await page.click('nav a[href="#contact"]'); await page.waitForTimeout(1200);
  expect(await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top)).toBeLessThan(450);
});

test('ants walk on the contact lines', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.evaluate(() => document.getElementById('contact').scrollIntoView()); await page.waitForTimeout(1500);
  const { ants, inked } = await page.evaluate(() => {
    const c = document.getElementById('nature'), k = c.width / c.getBoundingClientRect().width, ants = JSON.parse(c.dataset.ants || '[]');
    const g = c.getContext('2d'), inked = ants.map(a => { const d = g.getImageData(Math.round((a.x - 8) * k), Math.round((a.y - 8) * k), Math.round(16 * k), Math.round(10 * k)).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; return n; });
    return { ants, inked };
  });
  expect(ants.length).toBeGreaterThanOrEqual(2);
  const line = await page.evaluate(() => document.querySelector('.contact-list li').getBoundingClientRect().top);
  expect(Math.abs(ants[0].y - line)).toBeLessThan(4);       // standing on the line
  for (const n of inked) expect(n).toBeGreaterThan(10);    // and drawn
});

for (const [w, h] of [[1440, 810], [390, 844]]) test.describe(`${w}x${h}`, () => {
  test.use({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760 });
  test('the falling leaves keep clear of the text', async ({ page }) => {
    await page.goto('/'); await ready(page);
    for (const [sel, scroll] of [['#hero', 0], ['#about', 1]]) {
      if (scroll) { await page.evaluate(() => document.getElementById('about').scrollIntoView()); await page.waitForTimeout(800); }
      const z = (await zones(page)).filter(z => z.name === sel.slice(1));
      // where the words actually are: each line's box, not the (often full-width) block around it
      const texts = await page.evaluate(sel => [...document.querySelectorAll(`${sel} p, ${sel} h1, ${sel} h2, ${sel} .label`)].flatMap(e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; }).filter(r => r.width > 0).map(r => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })), sel);
      for (const zz of z) for (const t of texts) expect(overlaps(zz, t), `${sel} leaf zone over text`).toBe(false);
    }
  });
});

test('a tuft of grass grows under each work as it comes on screen, and there are no flowers', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.evaluate(() => document.getElementById('w-plico').scrollIntoView({ block: 'center' })); await page.waitForTimeout(1000);
  const g = await page.evaluate(() => JSON.parse(document.getElementById('nature').dataset.grass || '[]'));
  expect(g.find(x => x.id === 'sk-plico')?.grown).toBeGreaterThan(0.9);
  // Plico's tuft on the right of its section, Mantide's on the left
  const side = await page.evaluate(() => { const c = id => document.getElementById(id).closest('.work-item').getBoundingClientRect(); return { p: c('sk-plico'), m: c('sk-mantide') }; });
  expect(g.find(x => x.id === 'sk-plico').x).toBeGreaterThan(side.p.left + side.p.width * 0.6);
  // it grows out of the work's line, like the ants walk on the contact lines
  expect(Math.abs(g.find(x => x.id === 'sk-plico').y - side.p.top)).toBeLessThan(2);
  await page.evaluate(() => document.getElementById('w-mantide').scrollIntoView({ block: 'center' })); await page.waitForTimeout(1000);
  const g2 = await page.evaluate(() => JSON.parse(document.getElementById('nature').dataset.grass || '[]')), m = await page.evaluate(() => document.getElementById('w-mantide').getBoundingClientRect());
  expect(g2.find(x => x.id === 'sk-mantide').x).toBeLessThan(m.left + m.width * 0.4);
  expect(await page.evaluate(() => document.getElementById('nature').dataset.flowers)).toBeUndefined();
});
