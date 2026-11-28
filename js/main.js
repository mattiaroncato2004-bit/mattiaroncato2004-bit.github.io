import { extractBeads, tear } from './hero/portrait.js';
import { Stage } from './stage.js';
import { currentTheme, palette } from './lib/theme.js';
import { clamp01 } from './lib/geom.js';
import { RingController } from './method/ring.js';
import { RingView } from './method/ringView.js';
import { STEPS, LOOP_NOTE } from './method/steps.js';
import { renderKeyword, underline } from './ui/keyword.js';
import { drawPlico, drawMantide } from './work/sketches.js';

const mobile = matchMedia('(max-width: 760px)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;   // everything drawn in its final state, nothing pins
if (reduce) document.documentElement.classList.add('reduce');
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
  if (reduce) return { p: scrollY > innerHeight * 0.5 ? 1 : 0, visible: scrollY < end + innerHeight };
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
  const stage = new Stage($('stage'), { beads: kept, edge, grid, theme: currentTheme(), mobile, still: reduce });
  placeReadouts(stage);

  const lenis = window.Lenis && !reduce ? new window.Lenis({ lerp: 0.09 }) : null;
  // relayout only when the stage's box really changes (a phone toolbar showing or hiding does not change 100vh)
  let box = '';
  addEventListener('resize', () => { const r = $('stage').getBoundingClientRect(), k = `${Math.round(r.width)}x${Math.round(r.height)}`; if (k === box) return; box = k; stage.layout(); placeReadouts(stage); });
  addEventListener('pointermove', e => stage.setPointer(e.clientX, e.clientY));
  document.documentElement.addEventListener('pointerleave', () => stage.setPointer(null));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => stage.setTheme(currentTheme()));

  const method = setupMethod(lenis), work = setupWork();
  const say = $('v-say'), dO = $('v-do'), readout = document.querySelector('.exp-readout');
  const heroText = document.querySelectorAll('#hero > *'), expText = document.querySelectorAll('.exp-text, .exp-source');
  const frame = t => {
    lenis?.raf(t);
    const { p, visible } = passageProgress();
    if (visible) {
      stage.render(p, t);
      const s = reduce ? 1 : stage.shift || 0;
      say.textContent = `+${(0.66 * s).toFixed(2)}`; dO.textContent = `+${(0.36 * s).toFixed(2)}`;
      if (!reduce) {
        readout.style.opacity = clamp01((p - 0.6) / 0.08);
        heroText.forEach(el => { el.style.opacity = 1 - clamp01(p / 0.08); });
        expText.forEach(el => { el.style.opacity = clamp01((p - 0.3) / 0.08); });
      }
    }
    method.frame(t); work.frame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// The method section pins when the page reaches it; while pinned, each gesture turns the ring one step.
function setupMethod(lenis) {
  const sec = $('method'), qName = $('q-name'), qText = $('q-text'), note = $('loop-note');
  const ctrl = new RingController({}), view = new RingView($('ring'), currentTheme());
  if (reduce) view.t0 = -1e9;
  const leader = () => { if (reduce || mobile) return null; const q = document.querySelector('.method-q').getBoundingClientRect(), s = sec.getBoundingClientRect(); return Math.min(q.right, q.left + 420) - s.left + 16; };
  view.layout(leader());
  addEventListener('resize', () => view.layout(leader()));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { view.setTheme(currentTheme()); show(ctrl.index, false); });

  let shown = -1, timer = 0;
  const show = (i, animate = true) => {
    const st = STEPS[i], colour = palette(currentTheme()).accents[st.accent];
    const apply = () => { qName.textContent = `Step ${i + 1} · ${st.name}`; renderKeyword(qText, st.question, st.key, colour); qName.style.opacity = qText.style.opacity = 1; };
    shown = i; clearTimeout(timer);
    if (!animate) return apply();
    qName.style.opacity = qText.style.opacity = 0; timer = setTimeout(apply, 150);
  };
  show(0, false);

  // ring position: an unbounded counter, eased twice so it starts and stops softly
  let target = 0, s1 = 0, pos = 0, lastT = 0, lastY = scrollY, lockedAt = 0, draining = false, lastInput = 0;
  const top = () => sec.offsetTop;
  const lock = (from) => {
    ctrl.enter(from, performance.now());
    const want = from === 'below' ? 5 : 0; target = want + 6 * Math.round((pos - want) / 6);
    lockedAt = performance.now();
    lenis?.stop(); window.scrollTo(0, top()); lenis?.scrollTo(top(), { immediate: true, force: true });
    show(ctrl.index);
  };
  const unlock = () => { lenis?.start(); };
  const handle = (res, before) => {
    if (!res) return;
    if (res === 'step') { target += ctrl.index > before ? 1 : -1; show(ctrl.index); }
    // the loop closes: the rest of this gesture's momentum is absorbed, the page moves on with the next gesture
    if (res === 'loop') { target += 1; view.startLoop(performance.now()); show(0); note.textContent = LOOP_NOTE; note.style.opacity = 1; draining = true; }
    if (res === 'release-up') unlock();
  };
  // gestures are timed by when the input happened (event.timeStamp), not by when a busy page got to it
  // menu links always work: they release the ring; 'Experiments' lands on the finished experiment
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (ctrl.locked) { ctrl.release(); unlock(); }
    if (a.getAttribute('href') === '#experiment') {
      e.preventDefault();
      const ex = $('experiment'); window.scrollTo(0, ex.offsetTop + ex.offsetHeight - innerHeight); lenis?.scrollTo(ex.offsetTop + ex.offsetHeight - innerHeight, { immediate: true, force: true });
    }
  });
  const input = (dy, ts, discrete = false) => { lastInput = performance.now(); if (draining) return; const before = ctrl.index; handle(ctrl.onDelta(dy, ts, discrete), before); };
  addEventListener('wheel', e => {
    if (!ctrl.locked && !draining) return;
    e.preventDefault();
    if (e.ctrlKey) return;   // pinch-zoom on a trackpad: not a step
    input(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), e.timeStamp, e.deltaMode !== 0);
  }, { passive: false });
  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => { if (!ctrl.locked && !draining) return; e.preventDefault(); const y = e.touches[0].clientY; input((ty - y) * 2, e.timeStamp); ty = y; }, { passive: false });
  addEventListener('keydown', e => {
    if (!ctrl.locked) return;
    const d = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); ctrl.lastT = -Infinity; input(d * 100, e.timeStamp); }
  });

  return {
    frame(t) {
      const y = scrollY, T = top();
      if (reduce) { const r = sec.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) view.draw(0, t); return; }
      if (!ctrl.locked) {
        // only a scroll that arrives at the ring pins it; a jump that lands far past it (the menu) goes through
        const near = innerHeight * 0.6, jumped = Math.abs(y - lastY) > near;
        if (jumped) { if (Math.abs(y - T) < 2) lock('above'); }   // the menu's 'Paper' link lands on the ring: start at step 1
        else if (lastY < T && y >= T) lock('above');
        else if (lastY > T && y <= T) lock('below');
      } else if (Math.abs(y - T) > 1) {
        // just after pinning, absorb the overshoot; later, a scroll we did not cause (scrollbar, End, Tab, find) means: leave
        if (performance.now() - lockedAt < 400) window.scrollTo(0, T);
        else { ctrl.release(); unlock(); }
      }
      if (draining && performance.now() - lastInput > 250) { draining = false; unlock(); setTimeout(() => { note.style.opacity = 0; }, 3000); }   // the note stays 3 s after the gesture ends
      lastY = scrollY;
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60; lastT = t;
      const a = 1 - Math.exp(-dt * 10); s1 += (target - s1) * a; pos += (s1 - pos) * a;
      const r = sec.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) view.draw(pos, t);
    },
  };
}

boot();

// Each work's sketch draws itself as the work comes on screen (and undraws when scrolling back).
function setupWork() {
  const items = [['sk-plico', drawPlico], ['sk-mantide', drawMantide]].map(([id, draw]) => {
    const canvas = $(id), article = canvas.closest('.work-item');
    return { canvas, draw, ctx: canvas.getContext('2d'), kw: article.querySelector('.kw'), last: -1, w: 0, marked: false };
  });
  const size = it => { const r = it.canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); it.w = r.width; it.h = r.height; it.dpr = dpr; it.canvas.width = Math.round(r.width * dpr); it.canvas.height = Math.round(r.height * dpr); it.last = -1; };
  items.forEach(size);
  addEventListener('resize', () => items.forEach(size));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => items.forEach(it => { it.last = -1; }));
  return {
    frame() {
      for (const it of items) {
        const r = it.canvas.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const p = reduce ? 1 : clamp01((innerHeight - r.top) / (innerHeight * 0.85));
        if (p > 0.3 && !it.marked) { it.marked = true; underline(it.kw, palette(currentTheme()).accents[+it.kw.dataset.accent]); }
        if (Math.abs(p - it.last) < 0.001) continue;
        it.last = p;
        it.ctx.setTransform(it.dpr, 0, 0, it.dpr, 0, 0); it.ctx.clearRect(0, 0, it.w, it.h);
        it.draw(it.ctx, it.w, it.h, p, palette(currentTheme()), currentTheme());
      }
    },
  };
}
