import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripPoint, edgeCurve, crossings, stripOptions, facing, outerRadius } from '../../js/method/mobius.js';

const near = (p, q, eps = 1e-9) => Math.hypot(p[0] - q[0], p[1] - q[1]) < eps;
const TWO_PI = Math.PI * 2;
const angle = ([a, b]) => (Math.atan2(b, a) + TWO_PI) % TWO_PI;   // in [0, 2π)
const SLOT6 = 2 * Math.PI / 3, SLOT1 = Math.PI;                       // where steps 6 and 1 rest (step 1 on the left)

test('the edge closes on itself: after one loop one side has become the other', () => {
  const o = stripOptions();
  for (const u of [0, 0.7, 2.5, 4, 5.9]) {
    assert.ok(near(stripPoint(u, 1, o), stripPoint(u + TWO_PI, -1, o)), `u = ${u}`);
    assert.ok(!near(stripPoint(u, 1, o), stripPoint(u, -1, o), 1e-3), 'the two sides are apart');
  }
  const E = edgeCurve(400, o);
  assert.ok(near(E[0], E.at(-1)), 'one closed curve over 4π');
});

test('half a loop from where it stands upright, the band lies flat in the ring\'s plane', () => {
  const o = stripOptions(), u = o.phase + Math.PI;
  const r1 = Math.hypot(...stripPoint(u, 1, o).slice(0, 2)), r0 = Math.hypot(...stripPoint(u, -1, o).slice(0, 2));
  assert.ok(Math.abs(Math.abs(r1 - r0) - 2 * o.w) < 1e-6);
});

test('the edges cross once on screen, between where step 6 and step 1 rest', () => {
  const X = crossings(edgeCurve(400, stripOptions()));
  assert.equal(X.length, 1);
  const th = angle(X[0].p);
  assert.ok(th > SLOT6 + 0.2 && th < SLOT1 - 0.2, `crossing at ${th.toFixed(3)}`);
});

test('the band turns edge-on there and nowhere else', () => {
  const o = stripOptions(), X = crossings(edgeCurve(400, o)), at = angle(X[0].p);
  let min = 1, where = 0;
  for (let u = 0; u < TWO_PI; u += 0.002) { const f = Math.abs(facing(u, o)); if (f < min) { min = f; where = u; } }
  assert.ok(min < 0.03, `edge-on: ${min}`);
  assert.ok(Math.abs(where - at) < 0.25, `edge-on at ${where.toFixed(2)}, crossing at ${at.toFixed(2)}`);
  assert.ok(Math.abs(facing(o.phase + Math.PI, o)) > 0.7, 'flat part faces the viewer');
});

test('the strip stays inside the area of the ring and its ticks', () => {
  for (const p of edgeCurve(400, stripOptions())) {
    const r = Math.hypot(p[0], p[1]);
    assert.ok(r <= 1.16 && r >= 0.45, `r ${r.toFixed(3)}`);
  }
});

test('labels clear the strip: the outer radius is known at every slot', () => {
  const E = edgeCurve(400, stripOptions());
  for (let i = 0; i < 6; i++) {
    const r = outerRadius(E, Math.PI + i * Math.PI / 3);
    assert.ok(r > 0.8 && r < 1.16, `slot ${i}: ${r.toFixed(3)}`);
  }
});

test('depth: the left half is in front, the right half behind', () => {
  const o = stripOptions();
  assert.ok(stripPoint(Math.PI, 0, o)[2] > 0);
  assert.ok(stripPoint(0, 0, o)[2] < 0);
});
