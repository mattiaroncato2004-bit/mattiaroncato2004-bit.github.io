// Where the small things of nature are at a given time: pure, deterministic, no DOM.
import { rng, clamp01, smoothstep5 } from '../lib/geom.js';

// A leaf that falls through its zone now and then: one fall every `period` seconds, lasting `dur`.
// Each zone (seed) has its own rhythm and its own leaves. x, y are fractions of the zone; null while none falls.
export function leafFall(tSec, { seed = 1, period = 16, dur = 10 } = {}) {
  const tt = tSec + seed * 0.37, n = Math.floor(tt / period), local = tt - n * period;
  if (local > dur) return null;
  const r = rng(seed * 1013 + n * 7919), k = local / dur;
  const x0 = 0.3 + r() * 0.4, amp = 0.12 + r() * 0.1, ph = r() * 6.28, spin = r() < 0.5 ? -1 : 1;
  const x = clamp01(x0 + amp * Math.sin(k * Math.PI * 2.2 + ph));
  const rot = spin * (Math.sin(k * Math.PI * 3 + ph) * 0.9 + k * 1.2);
  const alpha = Math.min(1, k / 0.08, (1 - k) / 0.15);
  return { x, y: k, rot, alpha: clamp01(alpha), s: 0.85 + r() * 0.35 };
}

// The leaves of one zone (Mattia, 1 Dec 2026: «più foglie»): `n` leaves, each with its own path (seed + 50 j),
// spread evenly over the 16 s period, so two or three are falling at a time and the zone is never left empty.
// leafFall times a leaf by tSec + 0.37 seed: the offset cancels the seed's share and adds j/n of a period.
export function leavesIn(tSec, seed, n = 3) {
  const out = [];
  for (let j = 0; j < n; j++) {
    const off = (((j * (16 / n - 0.37 * 50)) % 16) + 16) % 16, lf = leafFall(tSec + off, { seed: seed + 50 * j });
    if (lf) out.push(lf);
  }
  return out;
}

// Ants walking along a line `width` px long, at `speed` px a second, alternately right and left, wrapping round.
export function antsOnLine(tSec, width, { n = 2, speed = 22 } = {}) {
  const span = width + 40;
  return Array.from({ length: n }, (_, i) => {
    const dir = i % 2 ? -1 : 1, x0 = width * (i + 0.3) / n;
    const x = ((((x0 + dir * speed * tSec) % span) + span) % span) - 20;
    return { x, dir };
  });
}

// How grown a tuft of grass is, from how far its work has come on screen (0 just entering, 1 well in view).
export const grow = p => smoothstep5((p - 0.4) / 0.35);

