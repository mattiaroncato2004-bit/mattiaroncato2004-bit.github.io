// The fixed canvas behind the hero and the experiment. The same beads are the portrait and, later, the people of the experiment.
import { makeStrands, stepStrands } from './hero/fringe.js';
import { beadSprite, accentSprite, glintSprite } from './lib/draw.js';
import { palette } from './lib/theme.js';

export class Stage {
  constructor(canvas, { beads, edge, grid, theme, mobile = false }) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.grid = grid; this.theme = theme; this.mobile = mobile;
    this.src = beads; this.edgeSrc = edge;
    this.pointer = null; this.last = 0;
    this.layout();
  }

  setTheme(theme) { this.theme = theme; }
  setPointer(x, y) { this.pointer = x == null ? null : { x, y }; }

  layout() {
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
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
  }

  lightAt(t) {
    if (this.pointer) return this.pointer;
    const c = this.box, s = t / 1000;
    return { x: c.x + c.w / 2 + Math.cos(s * 0.55) * c.w * 0.4, y: c.y + c.h * 0.42 + Math.sin(s * 0.8) * c.h * 0.3 };
  }

  render(progress, t) {
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60; this.last = t;
    const { ctx, dpr, theme } = this, pal = palette(theme), light = this.lightAt(t), glint = glintSprite();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const R = 170 * this.k, boost = theme === 'dark' ? 2 : 0.9;
    const shine = (x, y, r, a) => {
      const dx = light.x - x, dy = light.y - y, d = Math.hypot(dx, dy), f = 1 - d / R;
      if (f <= 0.02) return;
      ctx.globalAlpha = Math.min(1, f * f * boost * a); const o = r * 0.4 / (d || 1), s = r * 1.2;
      ctx.drawImage(glint, x + dx * o - s / 2, y + dy * o - s / 2, s, s);
    };

    // fringe: threads first, beads on them
    stepStrands(this.strands, dt, this.pointer, t / 1000);
    for (const S of this.strands) {
      const P = S.pts, n = P.length - 1;
      ctx.globalAlpha = S.alpha; ctx.strokeStyle = theme === 'dark' ? 'rgba(230,225,215,.28)' : 'rgba(30,30,32,.35)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (let k = 1; k <= n; k++) ctx.lineTo(P[k].x, P[k].y); ctx.stroke();
      for (let k = 1; k <= n; k++) {
        const last = k === n, h = Math.sin((S.seed * 53 + k) * 12.9898) * 43758.5453 % 1;
        if (S.bare && !last && k > 3) continue;
        if (!last && Math.abs(h) < 0.35) continue;
        const p = P[k], r = 2.5 * this.k * (1 - 0.55 * k / Math.max(n, 1));
        let spr;
        if (last && S.accent != null) spr = accentSprite(pal.accents[S.accent]);
        else { const m = Math.abs(Math.sin((S.seed * 31 + k) * 78.233) * 43758.5453 % 1); spr = beadSprite(m < 0.3 ? 'ceramic' : m < 0.42 ? 'glass' : 'metal', theme); }
        ctx.globalAlpha = 1; ctx.drawImage(spr, p.x - r, p.y - r, 2 * r, 2 * r);
      }
    }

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
}
