// Small things from nature around the method's strip, pure geometry, no DOM.
// Ants walk on the strip the way they do in Escher's Möbius Strip II: after one loop an ant is on the other side
// of the band, which is the same side.
import { stripPoint } from './mobius.js';

// where each ant starts along the loop (u0), how far from the band's centre it walks (v), radians a second
export const ANTS = [{ u0: 0.5, v: 0.4, speed: 0.05 }, { u0: 2.9, v: -0.36, speed: 0.04 }, { u0: 4.6, v: 0.3, speed: -0.045 }];

// an ant at tSec: its point on the strip (frame coordinates + depth), a point just ahead, and its heading
export function antAt(ant, o, tSec) {
  const u = ant.u0 + ant.speed * tSec, ahead = u + 0.02 * Math.sign(ant.speed);
  const p = stripPoint(u, ant.v, o), q = stripPoint(ahead, ant.v, o);
  return { u, p, q, heading: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}

