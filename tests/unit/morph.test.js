import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignTargets, beadPosition } from '../../js/experiment/morph.js';

const beads = n => Array.from({ length: n }, (_, i) => ({ hx: (i % 80) * 5, hy: Math.floor(i / 80) * 5, delay: (i % 7) / 7 }));
const slots = n => Array.from({ length: n }, (_, i) => ({ x: 600 + (i % 30) * 6, y: 400 + Math.floor(i / 30) * 6 }));

test('every slot gets exactly one bead', () => {
  const m = assignTargets(beads(5000), slots(600), 1);
  assert.equal(m.size, 600);
  assert.equal(new Set(m.values()).size, 600);
});

test('more slots than beads: every bead is used once', () => {
  const m = assignTargets(beads(100), slots(150), 1);
  assert.equal(m.size, 100);
});

test('f=0 is home, f=1 is the slot', () => {
  const b = { hx: 10, hy: 20, delay: 0.5 }, s = { x: 300, y: 400 };
  assert.deepEqual(beadPosition(b, s, 0), { x: 10, y: 20, alpha: 1, arrived: 0 });
  const e = beadPosition(b, s, 1);
  assert.equal(e.x, 300); assert.equal(e.y, 400); assert.equal(e.arrived, 1);
});

test('beads without a slot fade out', () => {
  const b = { hx: 10, hy: 20, delay: 0 };
  assert.equal(beadPosition(b, null, 0).alpha, 1);
  assert.equal(beadPosition(b, null, 1).alpha, 0);
});
