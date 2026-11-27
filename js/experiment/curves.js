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
}
