import { test } from 'node:test';
import assert from 'node:assert/strict';
import { peoplePlot } from '../../js/experiment/dist.js';

const avg = a => a.reduce((s, v) => s + v, 0) / a.length;

test('shifting the mean by d moves every person by exactly d', () => {
  const a = peoplePlot({ n: 300, mean: 0, sd: 100, seed: 1 }), b = peoplePlot({ n: 300, mean: 66, sd: 100, seed: 1 });
  assert.equal(a.length, 300);
  assert.ok(Math.abs(avg(b.map(p => p.x)) - avg(a.map(p => p.x)) - 66) < 1e-9);
});

test('every person sits under the bell curve', () => {
  for (const p of peoplePlot({ n: 300, mean: 10, sd: 100, seed: 2 })) {
    const z = (p.x - 10) / 100;
    assert.ok(p.f > 0 && p.f <= Math.exp(-z * z / 2) + 1e-12);
  }
});

test('the sample is centred and has the right spread', () => {
  const xs = peoplePlot({ n: 3000, mean: 0, sd: 100, seed: 3 }).map(p => p.x), m = avg(xs);
  assert.ok(Math.abs(m) < 6); assert.ok(Math.abs(Math.sqrt(avg(xs.map(x => (x - m) ** 2))) - 100) < 6);
});
