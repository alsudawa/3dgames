import * as THREE from 'three';
import { Component } from '../engine/Component.js';

/**
 * A camera that follows a target GameObject and can be orbited with the
 * mouse and zoomed with the wheel. Works for 3D follow-cams and, with a
 * fixed yaw + shallow pitch, for 2.5D side/iso views.
 *
 * Attach to any GameObject; it drives `ctx.engine.camera`.
 */
export class OrbitFollowCamera extends Component {
  constructor({
    target,
    distance = 12,
    minDistance = 5,
    maxDistance = 30,
    yaw = 0,
    pitch = 0.6,
    height = 1.5,
    rotateSpeed = 0.005,
    damping = 10,
  } = {}) {
    super();
    this.target = target;
    this.distance = distance;
    this.minDistance = minDistance;
    this.maxDistance = maxDistance;
    this.yaw = yaw;
    this.pitch = pitch;
    this.height = height;
    this.rotateSpeed = rotateSpeed;
    this.damping = damping;
    this._desired = new THREE.Vector3();
    this._lookAt = new THREE.Vector3();
  }

  update(dt, ctx) {
    const cam = ctx.engine.camera;
    const input = ctx.input;

    if (input.pointer.down) {
      this.yaw -= input.pointer.dx * this.rotateSpeed;
      this.pitch += input.pointer.dy * this.rotateSpeed;
    }
    this.pitch = clamp(this.pitch, 0.1, 1.4);
    this.distance = clamp(
      this.distance + input.pointer.wheel * 0.01,
      this.minDistance,
      this.maxDistance
    );

    const t = this.target.position;
    const cosP = Math.cos(this.pitch);
    this._desired.set(
      t.x + Math.sin(this.yaw) * cosP * this.distance,
      t.y + this.height + Math.sin(this.pitch) * this.distance,
      t.z + Math.cos(this.yaw) * cosP * this.distance
    );

    const k = 1 - Math.exp(-this.damping * dt);
    cam.position.lerp(this._desired, k);
    this._lookAt.set(t.x, t.y + this.height, t.z);
    cam.lookAt(this._lookAt);
  }
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
