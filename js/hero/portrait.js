// Turn a portrait photo into beads (people). Pure: works on {width, height, data} RGBA.
import { rng } from '../lib/geom.js';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// average the central square of the image into a grid x grid luminance map
function resample(img, grid) {
  // the central square; for a vertical photo, the top square, so the head is never cut
  const side = Math.min(img.width, img.height), ox = (img.width - side) / 2, oy = img.height > img.width ? 0 : (img.height - side) / 2, cell = side / grid;
  const L = new Float32Array(grid * grid);
  for (let gy = 0; gy < grid; gy++) for (let gx = 0; gx < grid; gx++) {
    let sum = 0, n = 0;
    const x0 = Math.floor(ox + gx * cell), x1 = Math.max(x0 + 1, Math.floor(ox + (gx + 1) * cell));
    const y0 = Math.floor(oy + gy * cell), y1 = Math.max(y0 + 1, Math.floor(oy + (gy + 1) * cell));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * img.width + x) * 4; sum += 0.299 * img.data[k] + 0.587 * img.data[k + 1] + 0.114 * img.data[k + 2]; n++; }
    L[gy * grid + gx] = sum / n;
  }
  return L;
}

// flood fill from the border over the background: small steps between neighbours, not too far from the border median
function background(L, grid) {
  // seeds: the top row and the sides, never the bottom, where the shirt always touches the edge
  const seeds = [];
  for (let i = 0; i < grid; i++) seeds.push(i, i * grid, i * grid + grid - 1);
  const vals = seeds.map(q => L[q]).sort((a, b) => a - b), median = vals[vals.length >> 1];
  const bg = new Uint8Array(grid * grid), stack = seeds.filter(q => Math.abs(L[q] - median) <= 16);
  while (stack.length) {
    const q = stack.pop();
    if (bg[q] || Math.abs(L[q] - median) > 70) continue;   // walls can be lit unevenly: follow the gradient, stop only at a real edge
    bg[q] = 1;
    const x = q % grid, y = (q / grid) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= grid || ny >= grid) continue;
      const nq = ny * grid + nx;
      if (!bg[nq] && Math.abs(L[nq] - L[q]) < 7) stack.push(nq);
    }
  }
  return bg;
}

export function extractBeads(img, { grid = 96 } = {}) {
  const L = resample(img, grid), bg = background(L, grid);
  const fg = [];
  for (let q = 0; q < grid * grid; q++) if (!bg[q]) fg.push(L[q]);
  if (!fg.length) return [];
  fg.sort((a, b) => a - b);
  const lo = fg[Math.floor(fg.length * 0.05)], hi = fg[Math.floor(fg.length * 0.97)], span = Math.max(1, hi - lo);
  const beads = [];
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
    const q = y * grid + x;
    if (bg[q]) continue;
    let t = Math.min(1, Math.max(0, (L[q] - lo) / span));
    t = t * t * (3 - 2 * t);
    const region = t < 0.45 ? 'garment' : 'face', h = hash(x, y);
    const material = region === 'face' ? 'metal' : h < 0.22 ? 'ceramic' : h < 0.30 ? 'glass' : 'metal';
    beads.push({ hx: x, hy: y, tone: t, material, region });
  }
  return beads;
}

// the garment tears at different heights: beads below the tear go, the tear points are where the fringe hangs from
export function tear(beads, { seed = 1, maxRows = 11 } = {}) {
  const r = rng(seed), lowest = new Map();
  let maxY = 0;
  for (const b of beads) { maxY = Math.max(maxY, b.hy); const l = lowest.get(b.hx); if (!l || b.hy > l.hy) lowest.set(b.hx, b); }
  const cut = new Map();
  for (const [x, b] of [...lowest.entries()].sort((a, c) => a[0] - c[0])) {
    if (b.region !== 'garment' || b.hy < maxY * 0.9) continue;
    cut.set(x, b.hy - Math.floor(Math.pow(r(), 1.4) * maxRows));
  }
  const kept = beads.filter(b => !(cut.has(b.hx) && b.hy > cut.get(b.hx)));
  // each strand hangs from the last bead left in its column and takes its tone, so shirt and fringe are one black garment
  const at = new Map(kept.map(b => [b.hx + ',' + b.hy, b]));
  const edge = [...cut.entries()].map(([x, y]) => ({ x, y, tone: at.get(x + ',' + y)?.tone ?? 0 }));
  return { kept, edge };
}

