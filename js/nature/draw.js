// Small things from nature, full and white in dark mode (ink in light). Each is painted solid on a scratch canvas
// (cuts like eyes, veins and stripes only cut that element) and then set on the page with its own opacity,
// so overlapping parts never show seams.
import { ginkgo } from './shapes.js';
let scratch = null;
// paint(g) draws at the origin in px, within a box of half-size `half`; the result lands at (x, y) with `alpha`
function place(ctx, x, y, half, alpha, paint) {
  if (alpha <= 0.01) return;
  scratch ??= document.createElement('canvas');
  const k = Math.abs(ctx.getTransform().a) || 1, side = Math.ceil(2 * half * k);
  if (scratch.width < side || scratch.height < side) { scratch.width = Math.max(scratch.width, side); scratch.height = Math.max(scratch.height, side); }
  const g = scratch.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, side, side);
  g.setTransform(k, 0, 0, k, half * k, half * k);
  paint(g);
  g.globalCompositeOperation = 'source-over';
  const a = ctx.globalAlpha; ctx.globalAlpha = alpha;
  ctx.drawImage(scratch, 0, 0, side, side, x - half, y - half, 2 * half, 2 * half);
  ctx.globalAlpha = a;
}
const cut = g => { g.globalCompositeOperation = 'destination-out'; };

// an ant seen from above, facing a: a big round head with eyes and mandibles, elbowed antennae, the thorax, the
// node of its thin waist, a plump striped gaster, and six legs from the thorax (front forward, middle out, hind back)
export function drawAnt(ctx, x, y, a, s, gait, color, alpha) {
  place(ctx, x, y, 7.4 * s, alpha, g => {
    g.rotate(a);
    g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(1, 0.4 * s);
    const LEGS = [[[1.0, 0.5], [2.2, 1.9], [3.6, 2.5]], [[0.4, 0.6], [0.7, 2.3], [-0.3, 3.4]], [[-0.2, 0.55], [-1.2, 2.1], [-3.5, 3.1]]];
    g.beginPath();
    LEGS.forEach(([h, k, f], j) => [1, -1].forEach(side => {
      const sw = Math.sin(gait + ((j + (side > 0 ? 0 : 1)) % 2) * Math.PI) * 0.55;
      g.moveTo(h[0] * s, side * h[1] * s); g.lineTo((k[0] + sw * 0.5) * s, side * k[1] * s); g.lineTo((f[0] + sw) * s, side * f[1] * s);
    }));
    g.stroke();
    g.lineWidth = Math.max(0.9, 0.32 * s);
    g.beginPath();
    for (const side of [1, -1]) { g.moveTo(3.6 * s, side * 0.55 * s); g.lineTo(4.2 * s, side * 1.9 * s); g.quadraticCurveTo(5.3 * s, side * 2.3 * s, 6.2 * s, side * 2.05 * s); }
    g.stroke();
    g.beginPath();   // the body as one shape
    for (const [f, rx, ry] of [[-4.15, 2.6, 1.85], [-1.45, 0.55, 0.5], [0.35, 1.6, 0.82], [2.75, 1.3, 1.2]]) { g.moveTo((f + rx) * s, 0); g.ellipse(f * s, 0, rx * s, ry * s, 0, 0, Math.PI * 2); }
    for (const side of [1, -1]) { g.moveTo(3.85 * s, side * 0.5 * s); g.quadraticCurveTo(4.7 * s, side * 0.55 * s, 4.65 * s, side * 0.1 * s); g.lineTo(4.0 * s, side * 0.15 * s); }
    g.fill();
    cut(g);   // the gaster's stripes and the eyes
    g.lineWidth = Math.max(0.7, 0.17 * s);
    g.beginPath();
    for (const f of [-3.3, -4.45]) { g.moveTo(f * s, -1.75 * s); g.quadraticCurveTo((f + 0.45) * s, 0, f * s, 1.75 * s); }
    g.stroke();
    g.beginPath(); for (const side of [1, -1]) { g.moveTo(3.4 * s, side * 0.82 * s); g.arc(3.1 * s, side * 0.82 * s, 0.3 * s, 0, Math.PI * 2); } g.fill();
  });
}

// a ginkgo leaf, `len` px from the stalk to the edge of its fan, full: one solid shape with its short stalk; rot turns it
export function drawLeaf(ctx, x, y, rot, len, color, alpha) {
  place(ctx, x, y, len * 0.9, alpha, g => {
    const { outline, attach: [ax, ay] } = ginkgo(len);
    g.rotate(rot); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round';
    g.beginPath(); outline.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill();
    g.lineWidth = Math.max(1.1, len * 0.06); g.beginPath(); g.moveTo(ax + len * 0.04, ay);
    g.quadraticCurveTo(ax - len * 0.14, ay + len * 0.02, ax - len * 0.24, ay + len * 0.08); g.stroke();
  });
}

// a tuft of grass h px tall growing from (x, y): n blades of uneven height, width and spacing, most leaning one
// way (dir 1 right, -1 left) and one the other; grown 0..1 raises them, sway -1..1 bends them; seed makes each tuft its own
export function drawGrass(ctx, x, y, h, grown, sway, color, alpha, seed = 1, n = 5, dir = 1) {
  if (grown <= 0.01) return;
  const rand = i => Math.abs(Math.sin((seed * 12.9898 + i * 78.233) * 43.758)) % 1;
  place(ctx, x, y, h * 1.4, alpha, g => {
    g.fillStyle = color; g.beginPath();
    let bx = -h * 0.2 * dir;
    for (let i = 0; i < n; i++) {
      const r = rand(i), r2 = rand(i + 17), r3 = rand(i + 31);
      bx += dir * h * (0.04 + 0.11 * r3);
      const hi = h * (0.32 + 0.68 * r * r) * grown, against = i === 1;
      const lean = (against ? -dir * (0.06 + 0.1 * r2) : dir * (0.08 + 0.42 * r2)) * h + sway * h * 0.07 * (0.6 + r);
      const tip = [bx + lean, -hi], c = [bx + lean * (0.15 + 0.2 * r3), -hi * 0.55], w = h * (0.03 + 0.035 * r2);
      g.moveTo(bx - w, 0); g.quadraticCurveTo(c[0] - w * 0.5, c[1], tip[0], tip[1]); g.quadraticCurveTo(c[0] + w * 0.5, c[1], bx + w, 0); g.closePath();
    }
    g.fill();
  });
}

