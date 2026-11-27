// The ring's state while the method section is pinned. One gesture = one step, whatever its length.
export class RingController {
  constructor({ steps = 6, gestureGapMs = 250, threshold = 60 } = {}) {
    Object.assign(this, { steps, gap: gestureGapMs, threshold });
    this.index = 0; this.locked = false; this.lastT = -Infinity; this.acc = 0; this.fired = false; this.lastAbs = 0; this.peak = 0;
  }

  // the gesture that scrolled the page into the section is spent: it does not also turn the ring
  enter(from, tMs = -Infinity) {
    this.locked = true; this.index = from === 'below' ? this.steps - 1 : 0;
    this.lastT = tMs; this.acc = 0; this.fired = true; this.lastAbs = 0; this.peak = 0;
  }

  // the menu takes the page elsewhere: let go
  release() { this.locked = false; }

  onDelta(dy, tMs) {
    if (!this.locked) return null;
    const abs = Math.abs(dy);
    // a new gesture: a pause, or a fresh swipe rising out of the fading momentum of the last one
    const pause = tMs - this.lastT > this.gap;
    const freshSwipe = this.fired && abs > 12 && abs > this.lastAbs * 1.6 && this.lastAbs < this.peak * 0.5;
    if (pause || freshSwipe) { this.acc = 0; this.fired = false; this.peak = 0; }
    this.lastT = tMs; this.lastAbs = abs; this.peak = Math.max(this.peak, abs);
    if (this.fired) return null;
    this.acc += dy;
    if (Math.abs(this.acc) < this.threshold) return null;
    this.fired = true;
    if (this.acc > 0) {
      if (this.index < this.steps - 1) { this.index++; return 'step'; }
      this.index = 0; this.locked = false; return 'loop';
    }
    if (this.index > 0) { this.index--; return 'step'; }
    this.locked = false; return 'release-up';
  }
}
