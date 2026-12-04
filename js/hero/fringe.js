// The fringe hanging from the torn garment: strands of beads, ragged at the bottom. Verlet physics, pure.
// Shirt and fringe are one black garment (Mattia, 1 Dec 2026): a strand carries on the column of the shirt it hangs from,
// a bead on every knot, one cell apart, in the tone of that column's last bead; strands of medium length, none trailing far.
import { rng } from '../lib/geom.js';

// knots one cell apart, so the fringe stays on the grid of the shirt
export const strandSeg = cell => cell;
// the bead on knot k of n: the size of the shirt bead above at the top, a quarter smaller at the end
export const beadRadius = (k, n, unit) => unit * (1 - 0.25 * k / Math.max(n, 1));
// a dark shirt tone, for a point that comes without one (an older cached portrait.js): the strand stays visible, never NaN
const SHIRT_TONE = 0.15;

export function makeStrands(edge, { seed = 1, maxLen = 30, seg = 7 } = {}) {
  const r = rng(seed);
  return edge.map((a, i) => {
    const n = 6 + Math.floor(Math.pow(r(), 1.3) * maxLen), s = seg;   // exactly one cell: the fringe stays on the grid of the shirt
    const pts = [];
    for (let k = 0; k <= n; k++) pts.push({ x: a.x, y: a.y + k * s, px: a.x, py: a.y + k * s });
    return { anchor: { x: a.x, y: a.y }, pts, seg: s, tone: a.tone ?? SHIRT_TONE, seed: i };
  });
}

export function stepStrands(strands, dt, pointer, t) {
  const f = Math.min(2, dt * 60);
  for (const S of strands) {
    const P = S.pts;
    P[0].x = S.anchor.x; P[0].y = S.anchor.y;
    for (let k = 1; k < P.length; k++) {
      const p = P[k], vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
      p.px = p.x; p.py = p.y;
      p.x += vx + Math.sin(t * 0.9 + S.seed * 0.08 + k * 0.15) * 0.022 * f;   // neighbours sway together, like cloth, so they do not cross
      p.y += vy + 0.32 * f;
      if (pointer) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600) { const d = Math.sqrt(d2) || 1; p.x += dx / d * (1 - d / 60) * 3.2 * f; p.y += dy / d * (1 - d / 60) * 1.2 * f; }
      }
    }
    for (let it = 0; it < 8; it++) for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - S.seg) / d;
      if (k === 1) { b.x -= dx * diff; b.y -= dy * diff; }
      else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
    }
    // follow the leader from the anchor down: exact lengths, the correction also moves the previous position so no energy is added
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const nx = a.x + dx / d * S.seg, ny = a.y + dy / d * S.seg;
      b.px += nx - b.x; b.py += ny - b.y; b.x = nx; b.y = ny;
    }
  }
}
