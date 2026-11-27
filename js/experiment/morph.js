// Which portrait bead becomes which person, and where a bead is during the flight.
import { rng, smoothstep5 } from '../lib/geom.js';

// each slot takes the nearest bead still free, slots visited in a seeded random order
export function assignTargets(beads, slots, seed) {
  const r = rng(seed), order = slots.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const free = new Uint8Array(beads.length).fill(1), map = new Map();
  let left = beads.length;
  for (const si of order) {
    if (!left) break;
    const s = slots[si];
    let best = -1, bd = Infinity;
    for (let i = 0; i < beads.length; i++) {
      if (!free[i]) continue;
      const dx = beads[i].hx - s.x, dy = beads[i].hy - s.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    free[best] = 0; left--; map.set(best, si);
  }
  return map;
}

// f: flight progress 0..1 for the whole crowd; each bead starts a little later according to its delay
export function beadPosition(b, slot, f) {
  const own = Math.min(1, Math.max(0, (f - b.delay * 0.4) / 0.6)), e = smoothstep5(own);
  if (!slot) return { x: b.hx, y: b.hy + e * e * 40, alpha: 1 - e, arrived: 0 };
  if (e === 1) return { x: slot.x, y: slot.y, alpha: 1, arrived: 1 };
  return { x: b.hx + (slot.x - b.hx) * e, y: b.hy + (slot.y - b.hy) * e - Math.sin(Math.PI * e) * 60, alpha: 1, arrived: e };
}
