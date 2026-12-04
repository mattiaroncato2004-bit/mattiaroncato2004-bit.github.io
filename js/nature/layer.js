// Small things from nature across the page, on one transparent layer over it that never takes a click.
// Each lives in an empty part of its section, measured on the page every frame, so it never sits on text:
// leaves falling, two or three at a time, on either side of the portrait and beside the About, a tuft of grass growing under each
// work out of its line (on the right of the first, on the left of the second), ants walking on the contact lines. The method's strip has its own ants and birds.
import { palette, currentTheme } from '../lib/theme.js';
import { clamp01 } from '../lib/geom.js';
import { leavesIn, antsOnLine, grow } from './paths.js';
import { drawAnt, drawLeaf, drawGrass } from './draw.js';

const $ = id => document.getElementById(id);
const onScreen = r => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

export class NatureLayer {
  constructor(canvas, { still = false } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.still = still; this.t0 = null; this.frame = 0;
    this.layout();
  }

  layout() {
    const dpr = Math.min(2, devicePixelRatio || 1); this.dpr = dpr; this.W = innerWidth; this.H = innerHeight;
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
  }

  // the empty parts of the page where a leaf may fall, in viewport coordinates
  zones() {
    const W = this.W, H = this.H, pad = Math.min(44, Math.max(20, W * 0.031)), out = [];
    const hero = $('hero').getBoundingClientRect(), box = JSON.parse($('stage').dataset.box || 'null');
    let x0 = box ? box.x + box.w + 40 : W * 0.72, x1 = W - pad - 10;
    if (x1 - x0 < 90) { x0 = W * 0.72; x1 = W - 8; }                       // a phone: the right edge, above the name
    out.push({ name: 'hero', kind: 'leaf', x: x0, y: hero.top + 96, w: x1 - x0, h: H * 0.5 });
    // the empty side left of the portrait, for leaves too (none on a phone: the portrait takes the width)
    const bx0 = Math.max(pad + 70, W * 0.07), bx1 = box ? box.x - 90 : 0;
    if (bx1 - bx0 >= 140) out.push({ name: 'hero', kind: 'leaf', x: bx0, y: hero.top + 96, w: bx1 - bx0, h: H * 0.5 });
    const about = $('about').getBoundingClientRect(), prose = $('about').querySelector('.prose').getBoundingClientRect();
    const ax0 = prose.right + 60, ax1 = W - pad;
    if (ax1 - ax0 >= 140) out.push({ name: 'about', kind: 'leaf', x: ax0, y: about.top + 80, w: ax1 - ax0, h: Math.max(0, about.height - 160) });
    return out;
  }

  draw(t) {
    if (this.t0 == null) this.t0 = t;
    const { ctx, dpr } = this, ink = palette(currentTheme()).ink, tn = this.still ? 30 : (t - this.t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.W, this.H);
    const report = this.frame++ % 6 === 0;

    // leaves fall through the empty zones, two or three at a time
    const zones = this.zones();
    zones.forEach((z, i) => {
      if (!onScreen({ top: z.y, bottom: z.y + z.h, left: z.x, right: z.x + z.w })) return;
      if (this.still) return;
      for (const lf of leavesIn(tn, 3 + i * 4)) drawLeaf(ctx, z.x + z.w * lf.x, z.y + z.h * lf.y, lf.rot, 17 * lf.s, ink, 0.9 * lf.alpha);
    });

    // a tuft of grass growing out of each work's line (the line above it is its ground), as the work comes on screen:
    // on the right for the first, on the left for the second
    const grass = [];
    document.querySelectorAll('.work-item canvas.sketch').forEach((c, i) => {
      const r = c.getBoundingClientRect(); if (!onScreen(r)) { grass.push({ id: c.id, grown: 0 }); return; }
      const p = clamp01((innerHeight - r.top) / (innerHeight * 0.85)), grown = this.still ? 1 : grow(p);
      const art = c.closest('.work-item').getBoundingClientRect(), right = i % 2 === 0, x = right ? art.right - art.width * 0.08 : art.left + art.width * 0.08, y = art.top;
      if (y > 0 && y < innerHeight) drawGrass(ctx, x, y, innerWidth < 760 ? 24 : 30, grown, this.still ? 0 : Math.sin(tn * 0.8 + i), ink, 0.85, 3 + i, 6, right ? -1 : 1);
      grass.push({ id: c.id, grown, x, y });
    });

    // ants walking on the contact lines, the first and the fourth
    const ants = [], lis = document.querySelectorAll('.contact-list li'), s = innerWidth < 760 ? 2.1 : 2.6;
    [[lis[0], 2], [lis[3], 1]].forEach(([li, n]) => {
      if (!li) return;
      const r = li.getBoundingClientRect(); if (!onScreen(r)) return;
      for (const a of antsOnLine(tn, r.width, { n, speed: 11 })) {
        const x = r.left + a.x, fade = clamp01(Math.min(a.x + 20, r.width + 20 - a.x) / 40);
        if (fade <= 0) continue;
        drawAnt(ctx, x, r.top, a.dir > 0 ? 0 : Math.PI, s, tn * 8, ink, 0.8 * fade);   // walking along the line like a thread
        ants.push({ x, y: r.top });
      }
    });

    if (report) {   // for the tests: where things are
      this.canvas.dataset.zones = JSON.stringify(zones);
      this.canvas.dataset.ants = JSON.stringify(ants);
      this.canvas.dataset.grass = JSON.stringify(grass);
    }
  }
}
