import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RingController } from '../../js/method/ring.js';

const flick = (r, t0, n = 60, dy = 40) => { const out = []; for (let i = 0; i < n; i++) out.push(r.onDelta(dy, t0 + i * 16)); return out.filter(Boolean); };
const fresh = () => { const r = new RingController({}); r.enter('above', -1000); return r; };

test('a long trackpad flick moves one step', () => { const r = fresh(); assert.deepEqual(flick(r, 0), ['step']); assert.equal(r.index, 1); });
test('a tiny scroll does nothing', () => { const r = fresh(); assert.deepEqual(flick(r, 0, 3, 10), []); assert.equal(r.index, 0); });
test('two gestures move two steps', () => { const r = fresh(); flick(r, 0); flick(r, 2000); assert.equal(r.index, 2); });
test('after step 6 one more gesture closes the loop and unlocks', () => {
  const r = fresh();
  for (let g = 0; g < 5; g++) flick(r, g * 2000);
  assert.equal(r.index, 5); assert.equal(r.locked, true);
  assert.deepEqual(flick(r, 20000), ['loop']);
  assert.equal(r.index, 0); assert.equal(r.locked, false);
});
test('scrolling up at step 1 releases upward', () => { const r = fresh(); assert.deepEqual(flick(r, 0, 60, -40), ['release-up']); assert.equal(r.locked, false); });
test('scrolling up turns back one step', () => { const r = fresh(); flick(r, 0); flick(r, 2000, 60, -40); assert.equal(r.index, 0); assert.equal(r.locked, true); });
test('entering from below starts at step 6', () => { const r = new RingController({}); r.enter('below', 0); assert.equal(r.index, 5); });
test('the gesture that brought the page in does not also turn the ring', () => { const r = new RingController({}); r.enter('above', 0); assert.deepEqual(flick(r, 8), []); assert.equal(r.index, 0); });
test('unlocked controller ignores input', () => { const r = new RingController({}); assert.equal(r.onDelta(500, 0), null); });
