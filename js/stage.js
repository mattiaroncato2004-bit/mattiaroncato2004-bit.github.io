// The fixed canvas behind the hero and the experiment. The same beads are the portrait and, later, the people of the experiment.
import { makeStrands, stepStrands } from './hero/fringe.js';
import { beadSprite, accentSprite, glintSprite } from './lib/draw.js';
import { palette } from './lib/theme.js';
import { peoplePlot } from './experiment/dist.js';
import { assignTargets, beadPosition } from './experiment/morph.js';
import { drawCurves } from './experiment/curves.js';
import { clamp01, easeInOutCubic } from './lib/geom.js';

const D = [0.66, 0.36];   // Webb & Sheeran (2006): change in intention, change in behavior

export class Stage {
  constructor(canvas, { beads, edge, grid, theme, mobile = false, still = false, area = null }) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.area = area;
    this.grid = grid; this.theme = theme; this.mobile = mobile; this.still = still;
    this.src = beads; this.edgeSrc = edge;
    this.pointer = null; this.last = 0;
    this.layout();
  }

  setTheme(theme) { this.theme = theme; }
  setPointer(x, y) { this.pointer = x == null || this.still ? null : { x, y }; }

  layout() {
    // size from the CSS box (100vh), not innerHeight: on phones the toolbar makes them differ
    const rect = this.canvas.getBoundingClientRect(), W = rect.width, H = rect.height, dpr = Math.min(2, devicePixelRatio || 1);
    this.W = W; this.H = H; this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    const S = Math.min(H * 0.62, W * 0.86, 560), X0 = (W - S) / 2, Y0 = Math.max(64, H * 0.08), cell = S / this.grid;
    this.S = S; this.cell = cell; this.box = { x: X0, y: Y0, w: S, h: S };
    this.canvas.dataset.box = JSON.stringify(this.box);
    const k = S / 470;
    this.k = k;
    this.beads = this.src.map(b => {
      const hx = X0 + (b.hx + 0.5) * cell, hy = Y0 + (b.hy + 0.5) * cell;
      return { ...b, hx, hy, x: hx, y: hy, vx: 0, vy: 0 };
    });
    const edge = this.edgeSrc.map(p => ({ x: X0 + (p.x + 0.5) * cell, y: Y0 + (p.y + 1) * cell }));
    this.strands = makeStrands(this.mobile ? edge.filter((_, i) => i % 2 === 0) : edge, { seed: 11, maxLen: this.mobile ? 40 : 70, seg: 6.6 * k });
    if (this.still) for (let i = 0; i < 240; i++) stepStrands(this.strands, 1 / 60, null, i / 60);   // let the fringe settle, then it stays still
    this.layoutExperiment();
  }

  layoutExperiment() {
    const W = this.W, H = this.H, k2 = Math.min(1.4, Math.max(0.55, Math.min(W / 1440, H / 810)));
    // a wider scale than before (same for both bands), so the two shifts and the gap between them read at a glance
    const X = this.mobile ? W * 0.55 : W * 0.5, SD = this.mobile ? Math.min(W * 0.16, 120 * k2) : Math.min(W * 0.115, 170 * k2);
    let h = Math.min(H * (this.mobile ? 0.15 : 0.2), 150 * k2), bases = [H * 0.5, H * 0.83];
    // on a phone the two bands share the space left between the statement and the source:
    // each band is its numbers (70 px), the curve (h) and the construction below it (0.32 h)
    const a = this.mobile && this.area;
    if (a) {
      const per = (a.bottom - a.top) / 2;
      h = Math.max(24, Math.min(h, (per - 70) / 1.32));
      bases = [0, 1].map(i => a.top + per * i + (per - 70 - 1.32 * h) / 2 + 70 + h);
    }
    this.exp = { X, SD, k2, bands: [0, 1].map(i => ({ base: bases[i], h, d: D[i] })) };
    this.canvas.dataset.bands = JSON.stringify(this.exp.bands.map(({ base, h }) => ({ base, h })));
    this.canvas.dataset.gap = JSON.stringify({ xDo: X + D[1] * SD, xSay: X + D[0] * SD, y: bases[1] - h - 26 });
    const n = Math.min(this.mobile ? 160 : 280, Math.floor(this.beads.length / 4.5));
    this.slots = [];
    this.exp.bands.forEach((B, i) => ['before', 'after'].forEach((group, g) => {
      for (const p of peoplePlot({ n, mean: 0, sd: SD, seed: 1 + i * 2 + g })) this.slots.push({ x: X + p.x, y: B.base - p.f * B.h, band: i, group });
    }));
    const map = assignTargets(this.beads, this.slots, 5);
    this.beads.forEach((b, i) => { b.slot = map.has(i) ? map.get(i) : -1; b.delay = (Math.sin(i * 91.7) * 43758.5453 % 1 + 1) % 1; });
  }

  // geometry the page needs to place the numbers next to the curves
  bandTops() { return this.exp.bands.map(B => B.base - B.h); }

  lightAt(t) {
    if (this.pointer) return this.pointer;
    const c = this.box, s = this.still ? 2 : t / 1000;
    return { x: c.x + c.w / 2 + Math.cos(s * 0.55) * c.w * 0.4, y: c.y + c.h * 0.42 + Math.sin(s * 0.8) * c.h * 0.3 };
  }

  render(progress, t) {
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60; this.last = t;
    const { ctx, dpr, theme } = this, pal = palette(theme), light = this.lightAt(t), glint = glintSprite();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const f = clamp01(progress / 0.38);                         // flight of the crowd
    this.shift = easeInOutCubic(clamp01((progress - 0.72) / 0.2)); // the 'after' group slides by d
    const fringeAlpha = clamp01(1 - f * 1.6);
    const R = 170 * this.k, boost = theme === 'dark' ? 2 : 0.9;
    const shine = (x, y, r, a) => {
      const dx = light.x - x, dy = light.y - y, d = Math.hypot(dx, dy), f = 1 - d / R;
      if (f <= 0.02) return;
      ctx.globalAlpha = Math.min(1, f * f * boost * a); const o = r * 0.4 / (d || 1), s = r * 1.2;
      ctx.drawImage(glint, x + dx * o - s / 2, y + dy * o - s / 2, s, s);
    };

    // fringe: threads first, beads on them
    if (fringeAlpha > 0 && !this.still) stepStrands(this.strands, dt, f > 0 ? null : this.pointer, t / 1000);
    for (const S of fringeAlpha > 0 ? this.strands : []) {
      const P = S.pts, n = P.length - 1;
      ctx.globalAlpha = S.alpha * fringeAlpha; ctx.strokeStyle = theme === 'dark' ? 'rgba(230,225,215,.28)' : 'rgba(30,30,32,.35)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (let k = 1; k <= n; k++) ctx.lineTo(P[k].x, P[k].y); ctx.stroke();
      for (let k = 1; k <= n; k++) {
        const last = k === n, h = Math.sin((S.seed * 53 + k) * 12.9898) * 43758.5453 % 1;
        if (S.bare && !last && k > 3) continue;
        if (!last && Math.abs(h) < 0.35) continue;
        const p = P[k], r = 2.5 * this.k * (1 - 0.55 * k / Math.max(n, 1));
        let spr;
        if (last && S.accent != null) spr = accentSprite(pal.accents[S.accent]);
        else { const m = Math.abs(Math.sin((S.seed * 31 + k) * 78.233) * 43758.5453 % 1); spr = beadSprite(m < 0.3 ? 'ceramic' : m < 0.42 ? 'glass' : 'metal', theme); }
        ctx.globalAlpha = fringeAlpha; ctx.drawImage(spr, p.x - r, p.y - r, 2 * r, 2 * r);
      }
    }

    if (f > 0) { this.renderCrowd(f, progress, pal, light, glint); return; }

    // portrait beads: the cursor pushes them, they spring home
    const RP = 50 * this.k, p = this.pointer;
    for (const b of this.beads) {
      if (p) {
        const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 < RP * RP) { const d = Math.sqrt(d2) || 1, f = (1 - d / RP) * 2; b.vx += dx / d * f; b.vy += dy / d * f; }
      }
      b.vx += (b.hx - b.x) * 0.06; b.vy += (b.hy - b.y) * 0.06; b.vx *= 0.82; b.vy *= 0.82; b.x += b.vx; b.y += b.vy;
      const pres = theme === 'dark' ? Math.pow(b.tone, 0.8) : Math.pow(1 - b.tone, 0.7), r = this.cell * 0.52 * (0.5 + 0.5 * pres), a = 0.2 + 0.8 * pres;
      ctx.globalAlpha = a; ctx.drawImage(beadSprite(b.material, theme), b.x - r, b.y - r, 2 * r, 2 * r);
      if (b.material === 'metal') shine(b.x, b.y, r, 0.35 + 0.65 * a);
    }
    ctx.globalAlpha = 1;
  }

  renderCrowd(f, progress, pal, light, glint) {
    const { ctx, theme, exp } = this, dotR = 2.3 * exp.k2;
    const before = beadSprite('ceramic', theme), after = beadSprite('metal', theme);
    for (const b of this.beads) {
      b.x = b.hx; b.y = b.hy; b.vx = b.vy = 0;
      const s = b.slot >= 0 ? this.slots[b.slot] : null;
      const target = s && { x: s.x + (s.group === 'after' ? exp.bands[s.band].d * exp.SD * this.shift : 0), y: s.y };
      const q = beadPosition(b, target, f);
      if (q.alpha <= 0.01) continue;
      const pres = theme === 'dark' ? Math.pow(b.tone, 0.8) : Math.pow(1 - b.tone, 0.7);
      const r0 = this.cell * 0.52 * (0.5 + 0.5 * pres), a0 = 0.2 + 0.8 * pres, r = r0 + (dotR - r0) * q.arrived;
      if (q.arrived < 1) { ctx.globalAlpha = q.alpha * a0 * (1 - q.arrived); ctx.drawImage(beadSprite(b.material, theme), q.x - r, q.y - r, 2 * r, 2 * r); }
      if (s && q.arrived > 0) { ctx.globalAlpha = q.arrived * (s.group === 'before' ? 0.55 : 1); ctx.drawImage(s.group === 'before' ? before : after, q.x - r, q.y - r, 2 * r, 2 * r); }
    }
    ctx.globalAlpha = 1;
    drawCurves(ctx, { X: exp.X, SD: exp.SD, gap: pal.accents[5], bands: exp.bands.map((B, i) => ({ ...B, color: i ? pal.accents[2] : pal.ink })) }, progress, this.shift, pal);
  }
}
