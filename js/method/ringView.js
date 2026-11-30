// The method as one sketched Möbius strip (geometry in mobius.js): the strip holds still, the six steps travel
// along it, and the active one stops on the left, in front of its question. The band turns edge-on between
// step 6 and step 1. Drawn like a design sketch: construction, loose passes, the final edge, pencil shading.
import { line, ellipsePoint, ellipseArc, swell, pen, clamp01, easeInOutCubic } from '../lib/geom.js';
import { fillTaper } from '../lib/draw.js';
import { palette } from '../lib/theme.js';
import { STEPS } from './steps.js';
import { stripOptions, stripPoint, edgeCurve, crossings, facing, outerRadius } from './mobius.js';
import { ANTS, antAt } from './nature.js';
import { drawAnt } from '../nature/draw.js';

const N = 320;   // points of the edge (it runs twice around, 4π)


export class RingView {
  constructor(canvas, theme) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.theme = theme; this.t0 = null; this.loopAt = -1e9; this.strip = null; }
  setTheme(theme) { this.theme = theme; }

  layout(leaderX) {
    const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    this.W = r.width; this.H = r.height; this.dpr = dpr; this.leaderX = leaderX;
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    const s = Math.min(r.width / 1440, r.height / 810), narrow = r.width < 760;
    this.narrow = narrow;
    this.C = narrow ? [r.width * 0.5, r.height * 0.47] : [r.width * 0.653, r.height * 0.5];
    this.RX = narrow ? Math.min(r.width * 0.29, 118) : 200 * Math.max(s, 0.6); this.RY = this.RX * 1.31; this.ROT = -0.10;
    this.strip = this.build();
  }

  P(r, th) { return ellipsePoint(this.C, this.RX, this.RY, this.ROT, r, th); }
  // a point of the ring's frame (a, b) on screen
  F(a, b) { const x = this.RX * a, y = this.RY * b, c = Math.cos(this.ROT), s = Math.sin(this.ROT); return [this.C[0] + x * c - y * s, this.C[1] + x * s + y * c]; }
  startLoop(t) { this.loopAt = t; }

  // everything about the strip that does not move, on screen: computed once per layout
  build() {
    const o = stripOptions(), E = edgeCurve(N, o), S = E.map(p => this.F(p[0], p[1])), X = crossings(E);
    // the edge as one stroke, opened where it passes behind itself (the pen lifts 6 px each side)
    let order = [];
    if (X.length) {
      const j = X[0].j, at = this.F(...X[0].p), far = i => Math.hypot(S[i][0] - at[0], S[i][1] - at[1]) > 6;
      let a = (j + 1) % N, b = j, guard = N / 4;   // bounded: a hidden canvas has no size, nothing is ever 6 px away
      while (!far(a) && guard-- > 0) a = (a + 1) % N;
      guard = N / 4;
      while (!far(b) && guard-- > 0) b = (b - 1 + N) % N;
      for (let i = a; i !== b; i = (i + 1) % N) order.push(i);
      order.push(b);
    } else for (let i = 0; i <= N; i++) order.push(i % N);
    // two loose passes that miss a little
    const loose = [[1.3, 0.012], [2.1, -0.009]].map(([seed, amp]) => edgeCurve(220, o, u => amp * (Math.sin(3 * u + seed) * 0.6 + Math.sin(5 * u + 2 * seed) * 0.4)).map(p => this.F(p[0], p[1])));
    // pencil shading where the ribbon turns: denser where it is seen edge-on
    const shade = [];
    for (let u = 0; u < Math.PI * 2; u += 0.028) {
      const sh = clamp01(1 - Math.abs(facing(u, o)) / 0.48);
      if (sh < 0.08) continue;
      const a = stripPoint(u, -0.86, o), b = stripPoint(u + 0.05, 0.86, o);
      shade.push({ pts: line(this.F(a[0], a[1]), this.F(b[0], b[1]), 6), sh, d: (a[2] + b[2]) / 2 });
    }
    // how far out the strip reaches at each angle, for the labels
    const reach = th => outerRadius(E, th, 0.12);
    return { o, pts: order.map(i => S[i]), depth: order.map(i => E[i][2]), loose, shade, reach };
  }

  draw(pos, t) {
    if (this.t0 == null) this.t0 = t;
    const { ctx, dpr } = this, pal = palette(this.theme), el = (t - this.t0) / 1000, k = (a, b) => easeInOutCubic(clamp01((el - a) / b));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.W, this.H);
    const { C, RX, RY, ROT } = this, st = this.strip, o = st.o, front = d => clamp01((d + 0.55) / 1.1);
    // construction: the perspective box, the two axes, the diagonals that find the centre, the centreline
    const box = [[-1.13, -1.1], [1.13, -1.1], [1.13, 1.1], [-1.13, 1.1]].map(([a, b]) => this.F(a, b));
    for (let i = 0; i < 4; i++) { const a = box[i], b = box[(i + 1) % 4], e = 0.12; fillTaper(ctx, line([a[0] - (b[0] - a[0]) * e, a[1] - (b[1] - a[1]) * e], [b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e], 30), 1, swell, pal.grey, 0.6, k(i * 0.15, 0.7)); }
    fillTaper(ctx, line(this.P(1.35, Math.PI), this.P(1.35, 0), 40), 1, swell, pal.grey, 0.75, k(0.5, 0.7));
    fillTaper(ctx, line(this.P(1.3, -Math.PI / 2), this.P(1.3, Math.PI / 2), 40), 1, swell, pal.grey, 0.75, k(0.6, 0.7));
    fillTaper(ctx, line(box[0], box[2], 30), 0.9, swell, pal.grey, 0.45, k(0.7, 0.6));
    fillTaper(ctx, line(box[1], box[3], 30), 0.9, swell, pal.grey, 0.45, k(0.78, 0.6));
    fillTaper(ctx, ellipseArc(C, RX, RY, ROT, o.R0, -0.2, Math.PI * 2 + 0.1, 120), 1, swell, pal.grey, 0.5, k(0.9, 0.7));
    // the strip by hand: two loose passes, then the final edge, thicker in front and gone over twice there
    st.loose.forEach((pts, i) => fillTaper(ctx, pts, 1, swell, pal.ink, 0.22, k(1.0 + i * 0.2, 1.1)));
    const n = st.pts.length, u = k(1.6, 1.3);
    fillTaper(ctx, st.pts, 2.8, x => (0.4 + 0.6 * front(st.depth[Math.round(x * (n - 1))])) * Math.min(1, x * 40, (1 - x) * 40), pal.ink, 0.5, u);
    let run = null;
    for (let i = 0; i <= n; i++) {
      const on = i < n && st.depth[i] > 0.05 && i / (n - 1) <= u;
      if (on) (run ??= []).push(st.pts[i]);
      else if (run) { if (run.length > 3) fillTaper(ctx, run, 2.8, swell, pal.ink, 0.6); run = null; }
    }
    // pencil shading where the ribbon turns
    const us = k(2.2, 0.7);
    st.shade.forEach(({ pts, sh, d }, i) => fillTaper(ctx, pts, 0.8, swell, pal.ink, (0.16 + 0.2 * front(d)) * sh, clamp01(us * 1.5 - i / st.shade.length * 0.5)));
    const still = this.t0 < -1e8, tn = still ? 20 : el, ink = pal.ink;
    // six ticks across the strip, travelling along it; the step at the left grows and takes its colour
    ctx.font = '300 15px "Hanken Grotesk"';
    STEPS.forEach((step, i) => {
      const th = Math.PI + (i - pos) * Math.PI / 3, uT = k(2.6 + i * 0.12, 0.6);
      if (uT <= 0) return;
      const d = Math.abs(((th - Math.PI + Math.PI * 3) % (Math.PI * 2)) - Math.PI), near = easeInOutCubic(1 - clamp01(d / (Math.PI / 3)));
      const a = stripPoint(th - 0.02, -1.3 - 0.15 * near, o), b = stripPoint(th + 0.015, 1.3 + 0.15 * near, o);
      const tk = line(this.F(a[0], a[1]), this.F(b[0], b[1]), 14), tw = 2.2 + 2.4 * near, dep = 0.6 + 0.4 * front((a[2] + b[2]) / 2);
      fillTaper(ctx, tk, tw, pen, pal.ink, (0.6 + 0.35 * near) * dep * uT * (1 - near), uT);
      if (near > 0.01) fillTaper(ctx, tk, tw, pen, pal.accents[step.accent], 0.95 * uT * near, uT);
      const lab = this.P(st.reach(th) + 0.14, th), txt = this.narrow ? String(i + 1) : `${i + 1}  ${step.name}`, w = ctx.measureText(txt).width;   // on a phone only the number: the name is under the ring
      const lx = lab[0] < C[0] - 30 ? lab[0] - w - 8 : lab[0] > C[0] + 30 ? lab[0] + 8 : lab[0] - w / 2, la = uT * (1 - near) * 0.6;
      if (la > 0.01) { ctx.globalAlpha = la; ctx.fillStyle = pal.bg; ctx.fillRect(lx - 6, lab[1] - 11, w + 12, 22); ctx.fillStyle = pal.ink; ctx.fillText(txt, lx, lab[1] + 5); ctx.globalAlpha = 1; }
    });
    // ants walking on the strip, as in Escher's Möbius Strip II: after one loop each is on the other side, the same side
    const ua = k(3.0, 0.8);
    if (ua > 0) {
      const sz = this.narrow ? 2.3 : 3.6 * Math.max(0.6, RX / 200);   // big enough to read as ants
      for (const ant of ANTS) {
        const a = antAt(ant, o, tn), p = this.F(a.p[0], a.p[1]), q = this.F(a.q[0], a.q[1]);
        drawAnt(ctx, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), sz, tn * 7, ink, ua * (0.45 + 0.45 * front(a.p[2])));
      }
    }
    // a fine leader from the strip to the question
    const ul = k(2.9, 0.6);
    if (ul > 0 && this.leaderX != null) { const a = this.P(st.reach(Math.PI) + 0.06, Math.PI); fillTaper(ctx, line(a, [this.leaderX, a[1] - 2], 30), 1, swell, pal.grey, 0.8, ul); }
    // the loop closing: a trace along the band from where step 6 rests, through the turn, to step 1, in step 1's
    // colour. It runs on one half of the band and comes out on the other: what was observed flips into the question.
    const lt = (t - this.loopAt) / 1000;
    if (lt >= 0 && lt < 2.8) {
      const dr = easeInOutCubic(clamp01(lt / 1.2)), fade = 1 - easeInOutCubic(clamp01((lt - 1.6) / 1.2)), trace = [];
      for (let i = 0; i <= 80; i++) { const p = stripPoint(2 * Math.PI / 3 + i / 80 * Math.PI / 3, 0.5, o); trace.push(this.F(p[0], p[1])); }
      fillTaper(ctx, trace, 3, pen, pal.accents[STEPS[0].accent], 0.95 * fade, dr);
    }
  }
}
