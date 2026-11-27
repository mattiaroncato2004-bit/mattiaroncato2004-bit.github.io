// Pure geometry for the sketch language. No DOM.
export const clamp01 = x => Math.min(1, Math.max(0, x));
export const smoothstep5 = x => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const easeInOutCubic = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

// stroke width profiles, t in 0..1 along the stroke
export const swell = t => Math.pow(Math.sin(Math.PI * clamp01(t)), 0.6);           // thin at both ends
export const pen = t => Math.pow(1 - t, 0.8) * (0.4 + 0.6 * Math.min(1, t * 10));   // quick attack, long thin tail
export const flat = () => 1;

export function line(a, b, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  return out;
}

export function bezier(p0, p1, p2, p3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
              u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}

// point at fraction r of the radii, angle theta, on an ellipse centred at c and rotated by rot
export function ellipsePoint(c, rx, ry, rot, r, theta) {
  const x = rx * r * Math.cos(theta), y = ry * r * Math.sin(theta);
  return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)];
}

export function ellipseArc(c, rx, ry, rot, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(ellipsePoint(c, rx, ry, rot, r, a0 + (a1 - a0) * i / n));
  return out;
}

export function gaussCurve(x0, x1, mu, sd, base, h, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = (x - mu) / sd; out.push([x, base - h * Math.exp(-z * z / 2)]); }
  return out;
}

// closed outline of a stroke whose width follows profile(t); upto draws only the first part
export function taperPolygon(pts, wmax, profile, upto = 1) {
  const n = pts.length;
  if (n < 2 || upto <= 0) return [];
  const m = Math.max(2, Math.min(n, Math.floor(n * upto)));
  const L = [], R = [];
  for (let i = 0; i < m; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = Math.max(0.25, wmax * profile(i / (n - 1))) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  return L.concat(R.reverse());
}

// seeded PRNG (mulberry32) and normal samples, so drawings are identical on every load
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
