import { Component } from '../engine/Component.js';

/** Continuously rotates the object — handy for collectibles and decor. */
export class Spin extends Component {
  constructor({ axis = 'y', speed = 2, bob = 0 } = {}) {
    super();
    this.axis = axis;
    this.speed = speed;
    this.bob = bob;
    this._t = 0;
    this._baseY = 0;
  }

  start() {
    this._baseY = this.object.position.y;
  }

  update(dt) {
    this.object.rotation[this.axis] += this.speed * dt;
    if (this.bob > 0) {
      this._t += dt;
      this.object.position.y = this._baseY + Math.sin(this._t * 3) * this.bob;
    }
  }
}
