// The method as a Möbius strip: pure geometry, no DOM.
// The textbook strip: the band turns half a turn, evenly, over one loop, so after one loop its two sides have
// become one. It holds still; the steps travel along it. Seen from where the ring was drawn, the band turns
// edge-on once, between step 6 and step 1: what was observed at step 6 flips into the question of step 1.
// Coordinates are in the ring's frame: a point (a, b) is drawn where ellipsePoint(C, RX, RY, ROT, 1, ·)
// puts (cos θ, sin θ). The ring's ellipse (RY = 1.31 RX) is a circle seen at a tilt about the vertical
// axis, so a point lifted out of the plane by z moves sideways by z·tan(tilt) and comes forward.

const TAN = Math.sqrt(1.31 * 1.31 - 1);   // tan of the tilt that makes the circle look like the ring
const SIN = TAN / 1.31, COS = 1 / 1.31;
const TWO_PI = Math.PI * 2;

// R0 centreline radius, w half-width, phase where the band stands upright (chosen so the edge-on crossing
// falls halfway between the slots of step 6 and step 1)
export function stripOptions({ R0 = 0.83, w = 0.27, phase = 5 * Math.PI / 6 + 1.2 } = {}) {
  return { R0, w, phase };
}

// the strip in 3D: the ring's plane is (x, y), z comes out of it; the band's angle turns by π per loop
function strip3(u, v, { R0, w, phase }) {
  const phi = (u - phase) / 2 + Math.PI / 2;
  const r = R0 + v * w * Math.cos(phi);
  return [r * Math.cos(u), r * Math.sin(u), v * w * Math.sin(phi)];
}

// a point of the strip: u along the loop (any real), v across it in [-1, 1]
// returns [a, b, depth]: frame coordinates and depth (> 0 in front, toward the viewer)
export function stripPoint(u, v, o) {
  const [x, y, z] = strip3(u, v, o);
  return [x + z * TAN, y, -x * SIN + z * COS];
}

// how squarely the band faces the viewer at u: about ±0.76 where it lies flat, 0 where it is seen edge-on.
// A pencil shades where this is small: that is where the ribbon turns.
export function facing(u, o) {
  const h = 1e-4, p = strip3(u + h, 0, o), q = strip3(u - h, 0, o), s = strip3(u, 1, o), t = strip3(u, -1, o);
  const du = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dv = [s[0] - t[0], s[1] - t[1], s[2] - t[2]];
  const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = Math.hypot(...n) || 1;
  return (-n[0] * SIN + n[2] * COS) / l;
}

// the edge: one closed curve over u in [0, 4π]; each point also carries its u
export function edgeCurve(n, o, wobble = null) {
  const out = new Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const u = 2 * TWO_PI * i / n, p = stripPoint(u, 1, o);
    if (wobble) { const k = 1 + wobble(u); p[0] *= k; p[1] *= k; }
    p.push(u); out[i] = p;
  }
  return out;
}

// how far out the strip reaches around angle th (frame units): labels sit just beyond it
export function outerRadius(E, th, width = 0.2) {
  let r = 0;
  for (const p of E) {
    const d = Math.abs(((Math.atan2(p[1], p[0]) - th) % TWO_PI + 3 * Math.PI) % TWO_PI - Math.PI);
    if (d < width) r = Math.max(r, Math.hypot(p[0], p[1]));
  }
  return r;
}

// where a closed polyline crosses itself: [{ p: [a, b], i, j }], segment i is the one in front there
export function crossings(pts) {
  const out = [], n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;   // neighbours across the closing point
      const [x3, y3] = pts[j], [x4, y4] = pts[j + 1];
      const den = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
      if (Math.abs(den) < 1e-12) continue;
      const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / den, s = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / den;
      if (t < 0 || t >= 1 || s < 0 || s >= 1) continue;
      const di = pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t, dj = pts[j][2] + (pts[j + 1][2] - pts[j][2]) * s;
      out.push(di >= dj ? { p: [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], i, j } : { p: [x3 + (x4 - x3) * s, y3 + (y4 - y3) * s], i: j, j: i });
    }
  }
  return out;
}
