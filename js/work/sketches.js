// How each work functions, drawn like a design sketch. Coordinates on an 800x600 sheet, scaled to the canvas.
import { line, bezier, ellipseArc, swell, pen, flat, clamp01, easeInOutCubic, rng, gauss } from '../lib/geom.js';
import { fillTaper, beadSprite } from '../lib/draw.js';

const win = (p, a, b) => easeInOutCubic(clamp01((p - a) / b));

function label(ctx, text, x, y, a, pal, align = 'left') {
  if (a <= 0.01) return;
  ctx.globalAlpha = a; ctx.fillStyle = pal.mute; ctx.font = '300 11px "Hanken Grotesk"'; ctx.textAlign = align;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.6px';
  ctx.fillText(text.toUpperCase(), x, y); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

// a rectangle drawn as four overshooting strokes
function sheet(ctx, x, y, w, h, rot, width, color, alpha, u) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (a, b) => [x + a * c - b * s, y + a * s + b * c];
  const corners = [P(0, 0), P(w, 0), P(w, h), P(0, h)];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], e = 0.08;
    fillTaper(ctx, line([a[0] - (b[0] - a[0]) * e, a[1] - (b[1] - a[1]) * e], [b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e], 12), width, swell, color, alpha, clamp01(u * 4 - i));
  }
}

export function drawPlico(ctx, W, H, p, pal, theme) {
  ctx.save(); ctx.scale(W / 800, H / 600);
  const g = pal.grey, ink = pal.ink, acc = pal.accents[1];
  // construction: the flow axis and three stations
  fillTaper(ctx, line([30, 312], [770, 300], 40), 1, swell, g, 0.8, win(p, 0, 0.2));
  for (const [i, x] of [150, 405, 630].entries()) fillTaper(ctx, line([x, 150], [x + 4, 460], 20), 1, swell, g, 0.6, win(p, 0.05 + i * 0.05, 0.15));
  // client documents: a loose pile of sheets
  const r = rng(3);
  for (let i = 0; i < 5; i++) sheet(ctx, 118 + r() * 30, 236 + i * 16 + r() * 6, 52, 66, -0.25 + r() * 0.5, 1.3, ink, 0.75, win(p, 0.15 + i * 0.04, 0.2));
  label(ctx, 'Client documents', 150, 452, win(p, 0.3, 0.1), pal, 'center');
  // they flow into the vault
  fillTaper(ctx, bezier([206, 304], [250, 284], [296, 282], [338, 296], 40), 2.2, pen, ink, 0.8, win(p, 0.35, 0.15));
  // vault per client: a box in perspective, construction first
  const v = [[345, 250], [465, 250], [465, 370], [345, 370]], d = [28, -22];
  fillTaper(ctx, line([330, 250 + 0], [520, 250 - 0], 20), 1, swell, g, 0.6, win(p, 0.4, 0.1));
  for (let i = 0; i < 4; i++) fillTaper(ctx, line(v[i], v[(i + 1) % 4], 12), 2, swell, ink, 0.85, win(p, 0.45 + i * 0.03, 0.1));
  for (const i of [0, 1, 2]) fillTaper(ctx, line(v[i], [v[i][0] + d[0], v[i][1] + d[1]], 8), 1.4, swell, ink, 0.6, win(p, 0.55, 0.08));
  fillTaper(ctx, line([v[0][0] + d[0], v[0][1] + d[1]], [v[1][0] + d[0], v[1][1] + d[1]], 12), 1.4, swell, ink, 0.6, win(p, 0.58, 0.08));
  fillTaper(ctx, line([v[1][0] + d[0], v[1][1] + d[1]], [v[2][0] + d[0], v[2][1] + d[1]], 12), 1.4, swell, ink, 0.6, win(p, 0.6, 0.08));
  label(ctx, 'Vault per client', 405, 452, win(p, 0.55, 0.1), pal, 'center');
  // the assistant cites its sources: three fine strokes from the vault to the draft, each ending on a numbered mark
  for (let i = 0; i < 3; i++) {
    const y0 = 280 + i * 30, y1 = 250 + i * 40;
    fillTaper(ctx, bezier([470, y0], [520, y0 - 30], [540, y1 + 20], [572, y1], 30), 1.3, pen, ink, 0.7, win(p, 0.62 + i * 0.04, 0.12));
    const a = win(p, 0.72 + i * 0.03, 0.06);
    if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = ink; ctx.font = '300 12px "Hanken Grotesk"'; ctx.fillText(String(i + 1), 578, y1 + 4); ctx.globalAlpha = 1; }
  }
  label(ctx, 'Cites its sources', 520, 200, win(p, 0.7, 0.1), pal, 'center');
  // the final draft, with ruled lines
  sheet(ctx, 600, 214, 104, 150, 0, 1.8, ink, 0.85, win(p, 0.7, 0.15));
  for (let i = 0; i < 6; i++) fillTaper(ctx, line([614, 240 + i * 16], [614 + 60 + (i % 3) * 8, 240 + i * 16], 10), 1, flat, g, 0.8, win(p, 0.78 + i * 0.015, 0.05));
  // a professional approves: one saffron stroke
  fillTaper(ctx, bezier([618, 340], [628, 352], [636, 360], [642, 362], 16).concat(bezier([642, 362], [660, 338], [680, 312], [698, 296], 24).slice(1)), 4, pen, acc, 0.95, win(p, 0.86, 0.12));
  label(ctx, 'A professional approves', 652, 452, win(p, 0.88, 0.1), pal, 'center');
  ctx.restore();
}

export function drawMantide(ctx, W, H, p, pal, theme) {
  ctx.save(); ctx.scale(W / 800, H / 600);
  const g = pal.grey, ink = pal.ink, acc = pal.accents[3];
  // construction: a map grid, slightly curved like a projection
  for (let i = 0; i < 4; i++) fillTaper(ctx, bezier([30, 120 + i * 120], [300, 110 + i * 120], [500, 130 + i * 120], [770, 118 + i * 120], 30), 1, swell, g, 0.55, win(p, i * 0.04, 0.18));
  for (let i = 0; i < 5; i++) fillTaper(ctx, line([110 + i * 150, 60], [130 + i * 150, 560], 30), 1, swell, g, 0.5, win(p, 0.05 + i * 0.03, 0.18));
  // the coast: two light passes and the final line
  const coast = bezier([40, 170], [220, 120], [260, 330], [420, 300], 60).concat(bezier([420, 300], [560, 275], [600, 470], [770, 450], 60).slice(1));
  fillTaper(ctx, coast.map(([x, y]) => [x + 2, y - 3]), 1, swell, ink, 0.3, win(p, 0.12, 0.2));
  fillTaper(ctx, coast, 2.4, swell, ink, 0.85, win(p, 0.2, 0.22));
  // photos: scattered dots that gather into the places they were taken
  const places = [[170, 230, 30], [330, 360, 46], [520, 330, 22], [650, 470, 34]], r = rng(9), photos = [];
  places.forEach(([x, y, n], k) => { for (let i = 0; i < n; i++) photos.push({ sx: 60 + r() * 680, sy: 90 + r() * 440, tx: x + gauss(r) * 16, ty: y + gauss(r) * 12, k }); });
  const gather = win(p, 0.3, 0.3), spr = beadSprite('metal', theme), sc = beadSprite('ceramic', theme);
  for (const ph of photos) {
    const x = ph.sx + (ph.tx - ph.sx) * gather, y = ph.sy + (ph.ty - ph.sy) * gather, rr = 3.2;
    ctx.globalAlpha = win(p, 0.22, 0.1); ctx.drawImage(ph.k === 1 ? spr : sc, x - rr, y - rr, 2 * rr, 2 * rr);
  }
  ctx.globalAlpha = 1;
  label(ctx, 'Photos', 60, 80, win(p, 0.22, 0.08) * (1 - gather), pal);
  // places you have been: a ring around each group
  places.forEach(([x, y, n], k) => {
    const rx = 26 + n * 0.7, ry = rx * 0.72;
    fillTaper(ctx, ellipseArc([x, y], rx, ry, -0.1, 1, -0.4, Math.PI * 2 - 0.1, 60), k === 1 ? 2.6 : 1.4, swell, k === 1 ? acc : ink, k === 1 ? 0.95 : 0.6, win(p, 0.62 + k * 0.04, 0.12));
  });
  label(ctx, 'Places you’ve been', 170, 300, win(p, 0.7, 0.1), pal, 'center');
  // one place suggests what to do nearby
  fillTaper(ctx, bezier([368, 330], [420, 260], [500, 210], [585, 196], 40), 1.6, pen, acc, 0.9, win(p, 0.82, 0.12));
  label(ctx, 'What to do nearby', 592, 200, win(p, 0.9, 0.1), pal);
  ctx.restore();
}
