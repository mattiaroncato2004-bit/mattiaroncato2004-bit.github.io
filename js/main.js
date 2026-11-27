import { extractBeads, tear } from './hero/portrait.js';
import { Stage } from './stage.js';
import { currentTheme } from './lib/theme.js';
import { clamp01 } from './lib/geom.js';

const mobile = matchMedia('(max-width: 760px)').matches;
const $ = id => document.getElementById(id);

async function loadImage(src) {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

// 0 at the top of the page, 1 when the experiment's sticky screen is about to leave
function passageProgress() {
  const e = $('experiment'), end = e.offsetTop + e.offsetHeight - innerHeight;
  return { p: clamp01(scrollY / end), visible: scrollY < end + innerHeight };
}

function placeReadouts(stage) {
  const tops = stage.bandTops();
  document.querySelectorAll('.readout').forEach((el, i) => { el.style.top = `${tops[i] - 70}px`; });
}

async function boot() {
  const grid = mobile ? 64 : 96;
  const beads = extractBeads(await loadImage('assets/portrait.png'), { grid });
  const { kept, edge } = tear(beads, { seed: 7, maxRows: Math.round(grid * 0.11) });
  const stage = new Stage($('stage'), { beads: kept, edge, grid, theme: currentTheme(), mobile });
  placeReadouts(stage);

  const lenis = window.Lenis ? new window.Lenis({ lerp: 0.09 }) : null;
  addEventListener('resize', () => { stage.layout(); placeReadouts(stage); });
  addEventListener('pointermove', e => stage.setPointer(e.clientX, e.clientY));
  document.documentElement.addEventListener('pointerleave', () => stage.setPointer(null));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => stage.setTheme(currentTheme()));

  const say = $('v-say'), dO = $('v-do'), readout = document.querySelector('.exp-readout');
  const heroText = document.querySelectorAll('#hero > *'), expText = document.querySelectorAll('.exp-text, .exp-source');
  const frame = t => {
    lenis?.raf(t);
    const { p, visible } = passageProgress();
    if (visible) {
      stage.render(p, t);
      const s = stage.shift || 0;
      say.textContent = `+${(0.66 * s).toFixed(2)}`; dO.textContent = `+${(0.36 * s).toFixed(2)}`;
      readout.style.opacity = clamp01((p - 0.6) / 0.08);
      heroText.forEach(el => { el.style.opacity = 1 - clamp01(p / 0.08); });
      expText.forEach(el => { el.style.opacity = clamp01((p - 0.3) / 0.08); });
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
