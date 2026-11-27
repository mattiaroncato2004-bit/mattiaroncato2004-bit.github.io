// The method as one sketched ring (approved prototype: metodo-v5.html).
import { line, ellipsePoint, ellipseArc, swell, pen, flat, clamp01, easeInOutCubic } from '../lib/geom.js';
import { fillTaper } from '../lib/draw.js';
import { palette } from '../lib/theme.js';
import { STEPS } from './steps.js';

export class RingView {
  constructor(canvas, theme) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.theme = theme; this.t0 = null; this.loopAt = -1e9; }
  setTheme(theme) { this.theme = theme; }

  layout(leaderX) {
    const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    this.W = r.width; this.H = r.height; this.dpr = dpr; this.leaderX = leaderX;
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    const s = Math.min(r.width / 1440, r.height / 810), narrow = r.width < 760;
    this.narrow = narrow;
    this.C = narrow ? [r.width * 0.5, r.height * 0.47] : [r.width * 0.653, r.height * 0.5];
    this.RX = narrow ? Math.min(r.width * 0.29, 118) : 200 * Math.max(s, 0.6); this.RY = this.RX * 1.31; this.ROT = -0.10;
  }

  P(r, th) { return ellipsePoint(this.C, this.RX, this.RY, this.ROT, r, th); }
  arc(r, a0, a1, n) { return ellipseArc(this.C, this.RX, this.RY, this.ROT, r, a0, a1, n); }
  startLoop(t) { this.loopAt = t; }

  draw(pos, t) {
    if (this.t0 == null) this.t0 = t;
    const { ctx, dpr } = this, pal = palette(this.theme), el = (t - this.t0) / 1000, k = (a, b) => easeInOutCubic(clamp01((el - a) / b));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.W, this.H);
    const { C, RX, RY, ROT } = this;
    // construction: the perspective box and the two axes
    const box = [[-1.13, -1.1], [1.13, -1.1], [1.13, 1.1], [-1.13, 1.1]].map(([a, b]) => { const x = RX * a, y = RY * b; return [C[0] + x * Math.cos(ROT) - y * Math.sin(ROT), C[1] + x * Math.sin(ROT) + y * Math.cos(ROT)]; });
    for (let i = 0; i < 4; i++) { const a = box[i], b = box[(i + 1) % 4], e = 0.12; fillTaper(ctx, line([a[0] - (b[0] - a[0]) * e, a[1] - (b[1] - a[1]) * e], [b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e], 30), 1, swell, pal.grey, 0.6, k(i * 0.15, 0.7)); }
    fillTaper(ctx, line(this.P(1.35, Math.PI), this.P(1.35, 0), 40), 1, swell, pal.grey, 0.75, k(0.5, 0.7));
    fillTaper(ctx, line(this.P(1.3, -Math.PI / 2), this.P(1.3, Math.PI / 2), 40), 1, swell, pal.grey, 0.75, k(0.6, 0.7));
    // the ring: two light passes, one final line
    fillTaper(ctx, this.arc(1.015, -0.3, Math.PI * 2 - 0.1, 200), 1, swell, pal.ink, 0.3, k(1.0, 1.0));
    fillTaper(ctx, this.arc(0.99, 0.2, Math.PI * 2 + 0.4, 200), 1, swell, pal.ink, 0.3, k(1.2, 1.0));
    fillTaper(ctx, this.arc(1, 0, Math.PI * 2, 240), 2.6, swell, pal.ink, 0.85, k(1.6, 1.2));
    // six ticks with their names; the step at the left grows and takes its colour
    ctx.font = '300 15px "Hanken Grotesk"';
    STEPS.forEach((st, i) => {
      const th = Math.PI + (i - pos) * Math.PI / 3, u = k(2.6 + i * 0.12, 0.6);
      if (u <= 0) return;
      const d = Math.abs(((th - Math.PI + Math.PI * 3) % (Math.PI * 2)) - Math.PI), near = easeInOutCubic(1 - clamp01(d / (Math.PI / 3)));
      const tk = line(this.P(0.93 - 0.05 * near, th), this.P(1.07 + 0.05 * near, th), 10), tw = 1.4 + 1.8 * near;
      fillTaper(ctx, tk, tw, flat, pal.ink, (0.55 + 0.4 * near) * u * (1 - near));
      if (near > 0.01) fillTaper(ctx, tk, tw, flat, pal.accents[st.accent], 0.95 * u * near);
      const lab = this.P(1.22, th), txt = this.narrow ? String(i + 1) : `${i + 1}  ${st.name}`, w = ctx.measureText(txt).width;   // on a phone only the number: the name is under the ring
      const lx = lab[0] < C[0] - 30 ? lab[0] - w - 8 : lab[0] > C[0] + 30 ? lab[0] + 8 : lab[0] - w / 2, la = u * (1 - near) * 0.6;
      if (la > 0.01) { ctx.globalAlpha = la; ctx.fillStyle = pal.bg; ctx.fillRect(lx - 6, lab[1] - 11, w + 12, 22); ctx.fillStyle = pal.ink; ctx.fillText(txt, lx, lab[1] + 5); ctx.globalAlpha = 1; }
    });
    // a fine leader from the ring to the question
    const ul = k(2.9, 0.6);
    if (ul > 0 && this.leaderX != null) { const a = this.P(1.12, Math.PI); fillTaper(ctx, line(a, [this.leaderX, a[1] - 2], 30), 1, swell, pal.grey, 0.8, ul); }
    // the loop closing: a trace from step 6 to step 1 in the colour of step 1, then it fades
    const lt = (t - this.loopAt) / 1000;
    if (lt >= 0 && lt < 2.8) {
      const dr = easeInOutCubic(clamp01(lt / 1.2)), fade = 1 - easeInOutCubic(clamp01((lt - 1.6) / 1.2));
      const th6 = Math.PI + (5 - pos) * Math.PI / 3, th1 = Math.PI + (6 - pos) * Math.PI / 3;
      fillTaper(ctx, this.arc(1.1, th6, th1, 80), 3, pen, pal.accents[STEPS[0].accent], 0.95 * fade, dr);
    }
  }
}
