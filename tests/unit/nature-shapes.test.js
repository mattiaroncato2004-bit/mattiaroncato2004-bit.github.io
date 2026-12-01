import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ginkgo } from '../../js/nature/shapes.js';

test('the leaf is a ginkgo: a fan from the stalk, wider than long, with a cleft in the middle of its edge', () => {
  const len = 100, { outline, attach } = ginkgo(len);
  assert.deepEqual(attach, [-50, 0], 'the stalk joins at the point of the fan');
  assert.deepEqual(outline[0], attach, 'the outline starts at the stalk');
  const ys = outline.map(p => p[1]), xs = outline.map(p => p[0]);
  const wide = Math.max(...ys) - Math.min(...ys), long = Math.max(...xs) - Math.min(...xs);
  assert.ok(wide > long, `a fan: ${wide.toFixed(1)} wide, ${long.toFixed(1)} long`);
  assert.ok(Math.abs(Math.max(...ys) + Math.min(...ys)) < 2, 'the two halves match');
  // the cleft: straight out from the stalk, the edge comes in well short of the rest of the fan
  const r = p => Math.hypot(p[0] - attach[0], p[1] - attach[1]);
  const mid = outline.reduce((a, p) => Math.abs(p[1]) < Math.abs(a[1]) && p !== outline[0] ? p : a, outline[1]);
  assert.ok(r(mid) < 0.8 * Math.max(...outline.map(r)), `cleft at ${r(mid).toFixed(1)}`);
});
