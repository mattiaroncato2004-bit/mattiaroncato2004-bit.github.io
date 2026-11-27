import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smoothstep5, easeInOutCubic, clamp01, line, bezier, ellipsePoint, gaussCurve, taperPolygon, swell, pen, flat } from '../../js/lib/geom.js';

test('taper with flat profile has constant width', () => {
  const poly = taperPolygon(line([0, 0], [100, 0], 50), 4, flat);
  const ys = poly.map(p => p[1]);
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 4) < 1e-9);
});

test('taper upto draws only part of the stroke', () => {
  assert.equal(taperPolygon(line([0, 0], [100, 0], 50), 4, flat, 0.5).length, 2 * Math.floor(51 * 0.5));
});

test('taper swell is thin at both ends', () => {
  assert.ok(swell(0) < 0.01 && swell(1) < 0.01 && Math.abs(swell(0.5) - 1) < 1e-9);
  assert.ok(pen(0.05) > pen(0.9));
});

test('ellipse point', () => {
  assert.deepEqual(ellipsePoint([0, 0], 200, 100, 0, 1, 0).map(Math.round), [200, 0]);
  assert.deepEqual(ellipsePoint([10, 10], 200, 100, 0, 0.5, Math.PI / 2).map(Math.round), [10, 60]);
});

test('gauss curve peaks at -h above base', () => {
  const g = gaussCurve(-300, 300, 0, 100, 0, 150, 600);
  assert.ok(Math.abs(Math.min(...g.map(p => p[1])) + 150) < 1e-6);
});

test('bezier hits its end points', () => {
  const b = bezier([0, 0], [10, 0], [20, 10], [30, 30], 20);
  assert.deepEqual(b[0], [0, 0]); assert.deepEqual(b[20].map(Math.round), [30, 30]); assert.equal(b.length, 21);
});

test('easing ends and clamp', () => {
  for (const f of [smoothstep5, easeInOutCubic]) { assert.equal(f(0), 0); assert.equal(f(1), 1); }
  assert.equal(clamp01(-2), 0); assert.equal(clamp01(3), 1);
});

test('a stroke that has not started yet draws nothing', () => {
  assert.deepEqual(taperPolygon(line([0, 0], [100, 0], 50), 4, flat, 0), []);
});
