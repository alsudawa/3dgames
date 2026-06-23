/**
 * Keyboard + pointer input with edge detection.
 *
 * Use `isDown` for held keys and `wasPressed` for one-shot actions
 * (e.g. jump). Call `lateUpdate()` once per frame, after game logic,
 * to clear per-frame edge state.
 */
export class Input {
  constructor(target = window) {
    this.target = target;
    this._down = new Set();
    this._pressed = new Set();
    this._released = new Set();

    this.pointer = { x: 0, y: 0, dx: 0, dy: 0, down: false, wheel: 0 };

    this._onKeyDown = (e) => {
      const code = e.code;
      if (!this._down.has(code)) this._pressed.add(code);
      this._down.add(code);
      // Prevent the page from scrolling on movement / jump keys.
      if (PREVENT_DEFAULT.has(code)) e.preventDefault();
    };
    this._onKeyUp = (e) => {
      this._down.delete(e.code);
      this._released.add(e.code);
    };
    this._onPointerDown = (e) => {
      this.pointer.down = true;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
    };
    this._onPointerUp = () => {
      this.pointer.down = false;
    };
    this._onPointerMove = (e) => {
      this.pointer.dx += e.clientX - this.pointer.x;
      this.pointer.dy += e.clientY - this.pointer.y;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
    };
    this._onWheel = (e) => {
      this.pointer.wheel += e.deltaY;
    };
    this._onBlur = () => {
      this._down.clear();
      this.pointer.down = false;
    };

    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('pointerdown', this._onPointerDown);
    target.addEventListener('pointerup', this._onPointerUp);
    target.addEventListener('pointermove', this._onPointerMove);
    target.addEventListener('wheel', this._onWheel, { passive: true });
    target.addEventListener('blur', this._onBlur);
  }

  isDown(code) {
    return this._down.has(code);
  }

  wasPressed(code) {
    return this._pressed.has(code);
  }

  wasReleased(code) {
    return this._released.has(code);
  }

  /** Returns -1..1 along an axis from two key groups. */
  axis(negKeys, posKeys) {
    let v = 0;
    if (negKeys.some((k) => this._down.has(k))) v -= 1;
    if (posKeys.some((k) => this._down.has(k))) v += 1;
    return v;
  }

  /** Clears per-frame state. Call after the game has read input. */
  lateUpdate() {
    this._pressed.clear();
    this._released.clear();
    this.pointer.dx = 0;
    this.pointer.dy = 0;
    this.pointer.wheel = 0;
  }

  dispose() {
    const t = this.target;
    t.removeEventListener('keydown', this._onKeyDown);
    t.removeEventListener('keyup', this._onKeyUp);
    t.removeEventListener('pointerdown', this._onPointerDown);
    t.removeEventListener('pointerup', this._onPointerUp);
    t.removeEventListener('pointermove', this._onPointerMove);
    t.removeEventListener('wheel', this._onWheel);
    t.removeEventListener('blur', this._onBlur);
  }
}

const PREVENT_DEFAULT = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

// Common semantic key groups, handy for game code.
export const Keys = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  jump: ['Space'],
};
