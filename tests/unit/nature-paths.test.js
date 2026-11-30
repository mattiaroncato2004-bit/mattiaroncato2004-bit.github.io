import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leafFall, antsOnLine, grow } from '../../js/nature/paths.js';

test('a leaf falls now and then: inside its zone, deterministic, swaying and turning, then gone', () => {
  let falling = 0, gone = 0;
  for (let t = 0; t < 64; t += 0.2) {
    const a = leafFall(t, { seed: 3 });
    assert.deepEqual(a, leafFall(t, { seed: 3 }));
    if (!a) { gone++; continue; }
    falling++;
    assert.ok(a.x >= 0 && a.x <= 1 && a.y >= 0 && a.y <= 1, 'inside its zone');
    assert.ok(a.alpha >= 0 && a.alpha <= 1);
  }
  assert.ok(falling > 60 && gone > 60, `falling ${falling}, gone ${gone}`);
  const a = leafFall(2, { seed: 3 }), b = leafFall(4, { seed: 3 });
  assert.ok(b.y > a.y, 'it falls');
  assert.notEqual(leafFall(2, { seed: 3 }).x, leafFall(2, { seed: 9 }).x, 'each zone its own leaf');
});

test('ants on a line walk along it and wrap around, always on it', () => {
  for (let t = 0; t < 40; t += 0.5) {
    const ants = antsOnLine(t, 600, { n: 2, speed: 22 });
    assert.equal(ants.length, 2);
    for (const a of ants) { assert.ok(a.x >= -20 && a.x <= 620, `x ${a.x}`); assert.ok(a.dir === 1 || a.dir === -1); }
  }
  const [a0] = antsOnLine(1, 600, { n: 2, speed: 22 }), [a1] = antsOnLine(2, 600, { n: 2, speed: 22 });
  assert.ok(Math.abs(Math.abs(a1.x - a0.x) - 22) < 1e-9 || Math.abs(a1.x - a0.x) > 500, 'steady pace, or the wrap');
});

test('the grass grows as its work comes on screen, and sinks back when it leaves', () => {
  assert.equal(grow(0), 0);
  assert.equal(grow(1), 1);
  assert.ok(grow(0.55) > 0 && grow(0.55) < 1);
  assert.ok(grow(0.7) > grow(0.55));
});
