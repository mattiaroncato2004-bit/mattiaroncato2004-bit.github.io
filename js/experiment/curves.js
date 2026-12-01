// The say–do gap drawn like a design sketch: construction first, then light passes, then the final line.
import { line, gaussCurve, swell, clamp01, easeInOutCubic } from '../lib/geom.js';
import { fillTaper } from '../lib/draw.js';

// L = { X, SD, bands: [{ base, h, d, color }] }, P = overall progress 0..1, shift = 0..1
export function drawCurves(ctx, L, P, shift, pal) {
  const { X, SD } = L;
  L.bands.forEach((B, i) => {
    const o = i * 0.04, k = (a, b) => easeInOutCubic(clamp01((P - a - o) / b));
    const { base, h, d, color } = B, mu = X + d * SD * shift;
    fillTaper(ctx, line([X - 3.6 * SD, base], [X + 4.2 * SD, base], 40), 1.2, swell, pal.grey, 0.9, k(0.38, 0.08));
    fillTaper(ctx, line([X, base + 22], [X, base - h - 50], 20), 1, swell, pal.grey, 0.9, k(0.42, 0.06));
    for (const s of [-1, 1]) {
      const xi = X + s * SD, yi = base - h * Math.exp(-0.5), slope = s * h * Math.exp(-0.5) / SD;
      fillTaper(ctx, line([xi - 1.5 * SD, yi - slope * 1.5 * SD], [xi + 1.5 * SD, yi + slope * 1.5 * SD], 20), 1, swell, pal.grey, 0.8, k(0.46, 0.08));
    }
    fillTaper(ctx, gaussCurve(X - 3.3 * SD, X + 3.3 * SD, X, SD, base, h, 140), 1.6, swell, pal.soft, 1, k(0.55, 0.1));
    fillTaper(ctx, gaussCurve(mu - 3.3 * SD, mu + 3.3 * SD, mu, SD, base + 2, h * 1.02, 140), 1.2, swell, color, 0.35, k(0.62, 0.08));
    fillTaper(ctx, gaussCurve(mu - 3.3 * SD, mu + 3.3 * SD, mu, SD, base, h, 140), 3.6, swell, color, 0.95, k(0.66, 0.08));
    if (shift > 0.02) {
      fillTaper(ctx, line([mu, base + 22], [mu, base - h - 50], 20), 1, swell, pal.grey, 0.9 * Math.min(1, shift * 3));
      const y = base - h - 26;
      ctx.globalAlpha = Math.min(1, shift * 3); ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X, y - 7); ctx.lineTo(X, y + 7); ctx.moveTo(mu, y - 7); ctx.lineTo(mu, y + 7); ctx.moveTo(X, y); ctx.lineTo(mu, y); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  if (L.gap && L.bands.length === 2 && shift > 0.02) drawGap(ctx, L, shift, pal);
}

// The gap, drawn in the Do band in the grey of the construction (no new colour): where behavior would be if people did what they said (the Say curve, dashed,
// projected down from its mean), the part of it that never happens (hatched), and its size as a dimension.
function drawGap(ctx, L, shift, pal) {
  const { X, SD, gap: red } = L, [S, B] = L.bands, { base, h } = B, a = Math.min(1, (shift - 0.02) * 3);
  const muS = X + S.d * SD * shift, muD = X + B.d * SD * shift, y = base - h - 26;
  const say = x => base - h * Math.exp(-0.5 * ((x - muS) / SD) ** 2), dO = x => base - h * Math.exp(-0.5 * ((x - muD) / SD) ** 2);
  ctx.save();
  ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = pal.grey; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
  ctx.beginPath(); ctx.moveTo(muS, S.base + 22); ctx.lineTo(muS, base + 22); ctx.stroke();
  ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = S.color; ctx.lineWidth = 1.3; ctx.setLineDash([5, 5]);
  ctx.beginPath(); gaussCurve(muS - 3.3 * SD, muS + 3.3 * SD, muS, SD, base, h, 140).forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = a; ctx.strokeStyle = red; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(muD, y); ctx.lineTo(muS, y); ctx.moveTo(muS, y - 7); ctx.lineTo(muS, y + 7); ctx.stroke();
  ctx.fillStyle = red; ctx.font = '300 11px "Hanken Grotesk", system-ui, sans-serif'; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.8px';
  ctx.fillText(`GAP −${((S.d - B.d) * shift).toFixed(2)}`, muS + 10, y);
  const x0 = (muS + muD) / 2, x1 = muS + 3.3 * SD;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 2) ctx.lineTo(x, say(x));
  for (let x = x1; x >= x0; x -= 2) ctx.lineTo(x, dO(x));
  ctx.closePath(); ctx.clip();
  ctx.globalAlpha = 0.75 * a; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = x0 - h; x < x1; x += 6) { ctx.moveTo(x, base + 2); ctx.lineTo(x + h + 4, base - h - 2); }
  ctx.stroke();
  ctx.restore();
}
