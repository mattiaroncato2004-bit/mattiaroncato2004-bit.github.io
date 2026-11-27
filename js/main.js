import { extractBeads, tear } from './hero/portrait.js';
import { Stage } from './stage.js';
import { currentTheme, palette } from './lib/theme.js';
import { clamp01 } from './lib/geom.js';
import { RingController } from './method/ring.js';
import { RingView } from './method/ringView.js';
import { STEPS, LOOP_NOTE } from './method/steps.js';
import { renderKeyword } from './ui/keyword.js';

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

  const method = setupMethod(lenis);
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
    method.frame(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// The method section pins when the page reaches it; while pinned, each gesture turns the ring one step.
function setupMethod(lenis) {
  const sec = $('method'), qName = $('q-name'), qText = $('q-text'), note = $('loop-note');
  const ctrl = new RingController({}), view = new RingView($('ring'), currentTheme());
  const leader = () => { const q = document.querySelector('.method-q').getBoundingClientRect(), s = sec.getBoundingClientRect(); return Math.min(q.right, q.left + 420) - s.left + 16; };
  view.layout(leader());
  addEventListener('resize', () => view.layout(leader()));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { view.setTheme(currentTheme()); show(ctrl.index, false); });

  let shown = -1, timer = 0;
  const show = (i, animate = true) => {
    const st = STEPS[i], colour = palette(currentTheme()).accents[st.accent];
    const apply = () => { qName.textContent = `Step ${i + 1} · ${st.name}`; renderKeyword(qText, st.question, st.key, colour); qName.style.opacity = qText.style.opacity = 1; };
    shown = i; clearTimeout(timer);
    if (!animate) return apply();
    qName.style.opacity = qText.style.opacity = 0; timer = setTimeout(apply, 380);
  };
  show(0, false);

  // ring position: an unbounded counter, eased twice so it starts and stops softly
  let target = 0, s1 = 0, pos = 0, lastT = 0, lastY = scrollY;
  const top = () => sec.offsetTop;
  const lock = (from) => {
    ctrl.enter(from, performance.now());
    const want = from === 'below' ? 5 : 0; target = want + 6 * Math.round((pos - want) / 6);
    lenis?.stop(); window.scrollTo(0, top()); lenis?.scrollTo(top(), { immediate: true, force: true });
    show(ctrl.index);
  };
  const unlock = () => { lenis?.start(); };
  const handle = (res, before) => {
    if (!res) return;
    if (res === 'step') { target += ctrl.index > before ? 1 : -1; show(ctrl.index); }
    if (res === 'loop') { target += 1; view.startLoop(performance.now()); show(0); note.textContent = LOOP_NOTE; note.style.opacity = 1; setTimeout(() => { note.style.opacity = 0; }, 3000); unlock(); }
    if (res === 'release-up') unlock();
  };
  // gestures are timed by when the input happened (event.timeStamp), not by when a busy page got to it
  const input = (dy, ts) => { const before = ctrl.index; handle(ctrl.onDelta(dy, ts), before); };
  addEventListener('wheel', e => { if (!ctrl.locked) return; e.preventDefault(); input(e.deltaY * (e.deltaMode === 1 ? 16 : 1), e.timeStamp); }, { passive: false });
  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => { if (!ctrl.locked) return; e.preventDefault(); const y = e.touches[0].clientY; input((ty - y) * 2, e.timeStamp); ty = y; }, { passive: false });
  addEventListener('keydown', e => {
    if (!ctrl.locked) return;
    const d = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); ctrl.lastT = -Infinity; input(d * 100, e.timeStamp); }
  });

  return {
    frame(t) {
      const y = scrollY, T = top();
      if (!ctrl.locked) {
        if (lastY < T && y >= T) lock('above');
        else if (lastY > T && y <= T) lock('below');
      } else if (Math.abs(y - T) > 1) window.scrollTo(0, T);
      lastY = scrollY;
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60; lastT = t;
      const a = 1 - Math.exp(-dt * 5.5); s1 += (target - s1) * a; pos += (s1 - pos) * a;
      const r = sec.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) view.draw(pos, t);
    },
  };
}

boot();
