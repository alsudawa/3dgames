/**
 * Tracks frame timing with a clamped delta to keep simulation stable
 * after tab switches or long frames.
 */
export class Time {
  constructor({ maxDelta = 0.1 } = {}) {
    this.maxDelta = maxDelta;
    this.elapsed = 0;
    this.delta = 0;
    this.frame = 0;
    this._last = performance.now() / 1000;
  }

  tick() {
    const now = performance.now() / 1000;
    let dt = now - this._last;
    this._last = now;
    if (dt > this.maxDelta) dt = this.maxDelta;
    this.delta = dt;
    this.elapsed += dt;
    this.frame += 1;
    return dt;
  }
}
