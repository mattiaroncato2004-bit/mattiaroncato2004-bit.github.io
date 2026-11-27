// Canvas helpers on top of geom.js.
import { taperPolygon } from './geom.js';

export function fillTaper(ctx, pts, wmax, profile, color, alpha = 1, upto = 1) {
  const poly = taperPolygon(pts, wmax, profile, upto);
  if (!poly.length || alpha <= 0) return;
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
}

function sprite(draw) { const s = document.createElement('canvas'); s.width = s.height = 64; draw(s.getContext('2d')); return s; }
const sphere = stops => sprite(g => { const gr = g.createRadialGradient(23, 21, 1, 32, 32, 31); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill(); });
const ceramic = (base, shade) => sprite(g => { const gr = g.createRadialGradient(26, 24, 4, 32, 32, 32); gr.addColorStop(0, base); gr.addColorStop(1, shade); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill(); });
const glass = rim => sprite(g => { g.strokeStyle = rim; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.stroke(); const gr = g.createRadialGradient(24, 22, 1, 24, 22, 12); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

const cache = new Map();
export function beadSprite(material, theme) {
  const key = material + theme;
  if (cache.has(key)) return cache.get(key);
  const dark = theme === 'dark';
  const s = material === 'ceramic' ? (dark ? ceramic('#5b5853', '#2e2c29') : ceramic('#d8d4cc', '#a7a197'))
          : material === 'glass' ? glass(dark ? 'rgba(235,230,220,.55)' : 'rgba(40,40,44,.55)')
          : dark ? sphere([[0, '#f4eee1'], [.3, '#a89c86'], [.72, '#4a4337'], [1, '#17140f']])
                 : sphere([[0, '#eceef0'], [.28, '#6c6f75'], [.7, '#26272b'], [1, '#0e0f11']]);
  cache.set(key, s); return s;
}
export function accentSprite(color) {
  const key = 'acc' + color;
  if (!cache.has(key)) cache.set(key, sphere([[0, '#ffffff'], [.25, color], [.8, color], [1, 'rgba(0,0,0,.6)']]));
  return cache.get(key);
}
let glint;
export function glintSprite() {
  return glint ||= sprite(g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,253,246,1)'); gr.addColorStop(.3, 'rgba(255,250,235,.55)'); gr.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
}
