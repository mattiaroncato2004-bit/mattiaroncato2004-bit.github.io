import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANTS, antAt } from '../../js/method/nature.js';
import { stripOptions, stripPoint } from '../../js/method/mobius.js';

const o = stripOptions();

test('the ants walk on the strip itself, and after one loop they are on the other side of the band', () => {
  for (const ant of ANTS) {
    const a = antAt(ant, o, 7.5), p = stripPoint(a.u, ant.v, o);
    assert.ok(Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) < 1e-9, 'on the surface');
    // one loop later, the same place on the band is where the other edge's side was: v has flipped
    const loop = 2 * Math.PI / Math.abs(ant.speed), b = antAt(ant, o, 7.5 + loop), q = stripPoint(a.u, -ant.v, o);
    assert.ok(Math.hypot(b.p[0] - q[0], b.p[1] - q[1]) < 1e-6, 'one loop later: the other side of the same band');
  }
});

test('an ant faces where it walks', () => {
  const ant = ANTS[0], a = antAt(ant, o, 3), b = antAt(ant, o, 3.05);
  const dir = Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0]), d = Math.abs(((a.heading - dir) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
  assert.ok(d < 0.2, `heading off by ${d.toFixed(3)}`);
});
