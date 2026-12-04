import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStrands, stepStrands, beadRadius } from '../../js/hero/fringe.js';

const edge = Array.from({ length: 40 }, (_, i) => ({ x: 100 + i * 5, y: 300 }));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a full fringe: strands of varied length, none trailing far, no bare threads', () => {
  const s = makeStrands(edge, { seed: 1, maxLen: 30, seg: 5 });
  assert.equal(s.length, edge.length);
  const lens = s.map(st => st.pts.length - 1);
  assert.ok(Math.min(...lens) >= 6, `shortest ${Math.min(...lens)}`);
  assert.ok(Math.max(...lens) <= 36, `longest ${Math.max(...lens)}`);
  assert.ok(Math.max(...lens) > 2.5 * Math.min(...lens), 'ragged at the bottom');
  assert.ok(s.every(st => !st.bare), 'no bare threads');
});

test('one colour: no strand ends in a coloured bead', () => {
  const s = makeStrands(edge, { seed: 1, maxLen: 30, seg: 5 });
  assert.ok(s.every(st => st.accent == null));
});

test('a strand is the shirt carried on: the tone of the bead it hangs from, beads that shrink only a little', () => {
  const s = makeStrands([{ x: 10, y: 50, tone: 0.12 }, { x: 15, y: 52, tone: 0.2 }], { seed: 1, maxLen: 20, seg: 5 });
  assert.deepEqual(s.map(st => st.tone), [0.12, 0.2]);
  for (const n of [6, 20, 36]) for (let k = 1; k <= n; k++) {
    const r = beadRadius(k, n, 3);
    assert.ok(r <= 3 && r >= 0.75 * 3 - 1e-9, `k ${k} of ${n}: ${r}`);
  }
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

test('the fringe carries on the shirt grid: knots exactly one cell apart, straight down from the last bead', () => {
  const s = makeStrands([{ x: 10, y: 50 }], { seed: 3, maxLen: 20, seg: 5 });
  assert.equal(s[0].seg, 5);
  s[0].pts.forEach((p, k) => assert.deepEqual([p.x, p.y], [10, 50 + 5 * k]));
});

test('a strand hung from a point without a tone (an older page from the cache) still gets the dark of the shirt, never NaN', () => {
  const [st] = makeStrands([{ x: 10, y: 50 }], { seed: 1, maxLen: 20, seg: 5 });
  assert.ok(Number.isFinite(st.tone) && st.tone < 0.45, `tone ${st.tone}`);
});
