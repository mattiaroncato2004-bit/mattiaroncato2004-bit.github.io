import { extractBeads, tear } from './hero/portrait.js';
import { Stage } from './stage.js';
import { currentTheme, palette } from './lib/theme.js';
import { clamp01, smoothstep5 } from './lib/geom.js';
import { RingView } from './method/ringView.js';
import { STEPS, LOOP_NOTE } from './method/steps.js';
import { renderKeyword, underline } from './ui/keyword.js';
import { drawPlico, drawMantide } from './work/sketches.js';
import { NatureLayer } from './nature/layer.js';

const isMobile = () => matchMedia('(max-width: 760px)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;   // everything drawn in its final state, nothing pins
if (reduce) document.documentElement.classList.add('reduce');
const $ = id => document.getElementById(id);

async function loadImage(src) {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

// 0 at the top of the page, 1 when the experiment's sticky screen is about to leave; exit = how far it has left since
function passageProgress() {
  const e = $('experiment'), end = e.offsetTop + e.offsetHeight - innerHeight, exit = Math.max(0, scrollY - end);
  if (reduce) return { p: scrollY > innerHeight * 0.5 ? 1 : 0, visible: scrollY < end + innerHeight, exit };
  return { p: clamp01(scrollY / end), visible: scrollY < end + innerHeight, exit };
}

function placeReadouts(stage) {
  const tops = stage.bandTops();
  document.querySelectorAll('.readout').forEach((el, i) => { el.style.top = `${tops[i] - 70}px`; });
}

// the portrait and the experiment: if the photo cannot load, the rest of the page still works
// the free space of the experiment's screen, between the statement and the source line
function expArea() {
  const s = document.querySelector('.exp-sticky').getBoundingClientRect();
  return { top: document.querySelector('.exp-text .statement').getBoundingClientRect().bottom - s.top + 10, bottom: document.querySelector('.exp-source').getBoundingClientRect().top - s.top - 8 };
}

async function loadStage() {
  const mobile = isMobile(), grid = mobile ? 64 : 96;
  const beads = extractBeads(await loadImage('assets/portrait.jpg'), { grid });
  const { kept, edge } = tear(beads, { seed: 7, maxRows: Math.round(grid * 0.11) });
  await document.fonts.ready;   // the statement's wrap decides the space left
  const stage = new Stage($('stage'), { beads: kept, edge, grid, theme: currentTheme(), mobile, still: reduce, area: expArea() });
  placeReadouts(stage);
  // relayout only when the stage's box really changes (a phone toolbar showing or hiding does not change 100vh)
  let box = '';
  addEventListener('resize', () => { const r = $('stage').getBoundingClientRect(), k = `${Math.round(r.width)}x${Math.round(r.height)}`; if (k === box) return; box = k; stage.mobile = isMobile(); stage.area = expArea(); stage.layout(); placeReadouts(stage); });
  addEventListener('pointermove', e => stage.setPointer(e.clientX, e.clientY));
  document.documentElement.addEventListener('pointerleave', () => stage.setPointer(null));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => stage.setTheme(currentTheme()));
  return stage;
}

function boot() {
  const lenis = window.Lenis && !reduce ? new window.Lenis({ lerp: 0.09 }) : null;
  const method = setupMethod(lenis), work = setupWork(), nature = new NatureLayer($('nature'), { still: reduce });
  addEventListener('resize', () => nature.layout());
  let stage = null;
  loadStage().then(s => { stage = s; }, err => console.error('portrait not loaded', err));
  const stageEl = $('stage'), say = $('v-say'), dO = $('v-do'), readout = document.querySelector('.exp-readout');
  const heroText = document.querySelectorAll('#hero > *'), expText = document.querySelectorAll('.exp-text, .exp-source');
  let lift = '';
  const frame = t => {
    lenis?.raf(t);
    const { p, visible, exit } = passageProgress();
    // the stage is fixed: once the experiment's screen starts to leave, the drawing leaves with it
    const l = exit > 0 ? `translateY(${-exit}px)` : '';
    if (l !== lift) { stageEl.style.transform = lift = l; }
    if (visible) {
      if (stage) {
        stage.render(p, t);
        const s = reduce ? 1 : stage.shift || 0;
        say.textContent = `+${(0.66 * s).toFixed(2)}`; dO.textContent = `+${(0.36 * s).toFixed(2)}`;
      }
      if (!reduce) {
        readout.style.opacity = clamp01((p - 0.6) / 0.08);
        heroText.forEach(el => { el.style.opacity = 1 - clamp01(p / 0.08); });
        expText.forEach(el => { el.style.opacity = clamp01((p - 0.3) / 0.08); });
      }
    }
    method.frame(t); work.frame(); nature.draw(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// The method section stays on screen for a stretch of the page while the ring turns with the scroll: one step
// every 70vh, then the loop closes and the page moves on. It follows the page's own scroll, so it behaves the same
// however the person scrolls (wheel, trackpad, keys, scrollbar, a finger) and wherever the pointer is.
// When the scroll comes to rest between two steps, it settles on the nearest one.
const LOOP_AT = 6, RUN = 6.5;   // six steps, the loop closed at 6, half a step to see it before the page moves on
function setupMethod(lenis) {
  const sec = $('method'), qName = $('q-name'), qText = $('q-text'), qMetric = $('q-metric'), note = $('loop-note');
  const view = new RingView($('ring'), currentTheme());
  if (reduce) view.t0 = -1e9;
  const leader = () => { if (reduce || isMobile()) return null; const q = document.querySelector('.method-q').getBoundingClientRect(), s = $('ring').getBoundingClientRect(); return Math.min(q.right, q.left + 420) - s.left + 16; };
  view.layout(leader());
  addEventListener('resize', () => view.layout(leader()));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { view.setTheme(currentTheme()); show(shown, false); });

  let shown = -1, timer = 0;
  const show = (i, animate = true) => {
    const st = STEPS[i], colour = palette(currentTheme()).accents[st.accent];
    const apply = () => { qName.textContent = `Step ${i + 1} · ${st.name}`; renderKeyword(qText, st.question, st.key, colour); qMetric.textContent = `Measured by · ${st.metric}`; qName.style.opacity = qText.style.opacity = qMetric.style.opacity = 1; };
    shown = i; clearTimeout(timer);
    if (!animate) return apply();
    qName.style.opacity = qText.style.opacity = qMetric.style.opacity = 0; timer = setTimeout(apply, 150);
  };
  show(0, false);

  // where the scroll is, in steps: 0 at the section's top, RUN when it lets go
  const span = () => Math.max(1, sec.offsetHeight - innerHeight);
  const stepsAt = y => (y - sec.offsetTop) / span() * RUN;
  const yOf = k => sec.offsetTop + k / RUN * span();
  let pos = 0, lastT = 0, looped = false, lastScroll = performance.now(), settle = null;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  // the settling gives way at once to the person: any wheel, finger or key cancels it
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => { settle = null; }, { passive: true });
  // the menu's 'Experiment' lands on the finished experiment
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#experiment"]');
    if (!a) return;
    e.preventDefault();
    const ex = $('experiment'), y = ex.offsetTop + ex.offsetHeight - innerHeight;
    window.scrollTo(0, y); lenis?.scrollTo(y, { immediate: true, force: true });
  });

  return {
    frame(t) {
      const r = sec.getBoundingClientRect(), onScreen = r.bottom > 0 && r.top < innerHeight;
      if (reduce) { if (onScreen) view.draw(0, t); return; }
      const s = Math.min(RUN, Math.max(0, stepsAt(scrollY)));
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60; lastT = t;
      // like a dial with detents: the ring rests on its tick for the first and last 22% of each stretch and turns in between
      const detent = x => { const k = Math.floor(x); return k + smoothstep5((x - k - 0.22) / 0.56); };
      pos += ((s >= LOOP_AT ? LOOP_AT : detent(s)) - pos) * (1 - Math.exp(-dt * 14));
      const ring = Math.min(pos, LOOP_AT), i = ((Math.round(ring) % 6) + 6) % 6;
      if (i !== shown) show(i);
      // the loop: past step 6 the ring turns back to step 1 through the twist, and the note says why
      if (s >= LOOP_AT - 0.5 && !looped) { looped = true; view.startLoop(performance.now()); note.textContent = LOOP_NOTE; note.style.opacity = 1; }
      else if (s < LOOP_AT - 0.6 && looped) { looped = false; note.style.opacity = 0; }
      // at rest between two steps: settle on the nearest one, quickly (0.14 s after the scroll stops, in 0.3 s), unless the page moves under it
      const now = performance.now(), k = Math.round(s);
      if (!settle && now - lastScroll > 140 && s > 0.02 && s < LOOP_AT && Math.abs(s - k) > 0.03) settle = { from: scrollY, to: yOf(k), t0: now, last: scrollY };
      if (settle) {
        if (Math.abs(scrollY - settle.last) > 1.5) settle = null;          // someone else moved the page: let go
        else {
          const x = Math.min(1, (now - settle.t0) / 300), y = settle.from + (settle.to - settle.from) * (1 - Math.pow(1 - x, 3));
          if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
          settle.last = scrollY;
          if (x >= 1) settle = null;
        }
      }
      if (onScreen) view.draw(ring, t);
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
