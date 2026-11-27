import { extractBeads, tear } from './hero/portrait.js';
import { Stage } from './stage.js';
import { currentTheme } from './lib/theme.js';

const mobile = matchMedia('(max-width: 760px)').matches;

async function loadImage(src) {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

async function boot() {
  const grid = mobile ? 64 : 96;
  const beads = extractBeads(await loadImage('assets/portrait.png'), { grid });
  const { kept, edge } = tear(beads, { seed: 7, maxRows: Math.round(grid * 0.11) });
  const stage = new Stage(document.getElementById('stage'), { beads: kept, edge, grid, theme: currentTheme(), mobile });

  addEventListener('resize', () => stage.layout());
  addEventListener('pointermove', e => stage.setPointer(e.clientX, e.clientY));
  document.documentElement.addEventListener('pointerleave', () => stage.setPointer(null));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => stage.setTheme(currentTheme()));

  const frame = t => { stage.render(0, t); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}

boot();
