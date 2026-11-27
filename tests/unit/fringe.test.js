import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStrands, stepStrands } from '../../js/hero/fringe.js';

const edge = Array.from({ length: 40 }, (_, i) => ({ x: 100 + i * 5, y: 300 }));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('strands hang from the edge, lengths vary, a few are long', () => {
  const s = makeStrands(edge, { seed: 1, maxLen: 70, seg: 7 });
  assert.equal(s.length, edge.length);
  const lens = s.map(st => st.pts.length);
  assert.ok(Math.max(...lens) > 3 * Math.min(...lens));
  assert.ok(lens.filter(l => l > 30).length < lens.length / 2, 'mostly short');
});

test('segments keep their length under gravity', () => {
  const s = makeStrands(edge, { seed: 2, maxLen: 40, seg: 7 });
  for (let i = 0; i < 300; i++) stepStrands(s, 1 / 60, null, i / 60);
  for (const st of s) for (let k = 1; k < st.pts.length; k++) assert.ok(Math.abs(dist(st.pts[k], st.pts[k - 1]) - st.seg) < 0.6);
  for (const st of s) assert.deepEqual([st.pts[0].x, st.pts[0].y], [st.anchor.x, st.anchor.y]);
});

test('the pointer pushes threads away', () => {
  const s = makeStrands(edge, { seed: 4, maxLen: 40, seg: 7 });
  for (let i = 0; i < 120; i++) stepStrands(s, 1 / 60, null, i / 60);
  const st = s.find(q => q.pts.length > 12), node = st.pts[8];
  const pointer = { x: node.x + 10, y: node.y }, before = node.x;
  for (let i = 0; i < 10; i++) stepStrands(s, 1 / 60, pointer, 2 + i / 60);
  assert.ok(st.pts[8].x < before - 1, `moved from ${before} to ${st.pts[8].x}`);
});
