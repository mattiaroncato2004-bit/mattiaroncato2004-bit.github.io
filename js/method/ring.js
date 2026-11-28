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

  // discrete: a wheel notch in line or page mode, which is always a whole gesture
  onDelta(dy, tMs, discrete = false) {
    if (!this.locked) return null;
    const abs = Math.abs(dy), since = tMs - this.lastT;
    // a fresh swipe rising out of the fading momentum of the last one: two rising events in a row,
    // so one coalesced event (a busy browser merging two) is not mistaken for a new swipe
    const rise = abs > 12 && abs > this.lastAbs * 1.3;
    if (rise && !this.rising) { this.floor = this.lastAbs; this.afterFire = this.fired; }   // a rising streak begins
    this.rising = rise ? (this.rising || 0) + 1 : 0;
    const freshSwipe = this.fired && this.afterFire && this.rising >= 2 && this.floor < this.peak * 0.5;
    if (since > this.gap || freshSwipe) {
      // a pause starts a new gesture; small slow notches keep adding up for a second unless a step already fired
      if (this.fired || since > 1000 || freshSwipe) this.acc = 0;
      this.fired = false; this.peak = 0;
    }
    this.lastT = tMs; this.lastAbs = abs; this.peak = Math.max(this.peak, abs);
    if (this.fired) return null;
    this.acc += dy;
    if (!discrete && Math.abs(this.acc) < this.threshold) return null;
    this.fired = true;
    if (this.acc > 0) {
      if (this.index < this.steps - 1) { this.index++; return 'step'; }
      this.index = 0; this.locked = false; return 'loop';
    }
    if (this.index > 0) { this.index--; return 'step'; }
    this.locked = false; return 'release-up';
  }
}
