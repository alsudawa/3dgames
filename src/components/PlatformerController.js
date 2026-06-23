import * as THREE from 'three';
import { Component } from '../engine/Component.js';
import { Keys } from '../engine/Input.js';
import { resolveAgainst } from '../engine/Collision.js';

/**
 * A 2.5D / 3D character controller: planar movement on the XZ plane with
 * gravity + jumping on Y, resolved against the scene's AABB colliders.
 *
 * Set `planeLock` to constrain movement for a true 2.5D side-scroller:
 *   'xz' (default) - full top-down/3D movement
 *   'x'            - side-scroller, locked to the X axis (classic 2.5D)
 */
export class PlatformerController extends Component {
  constructor({
    speed = 6,
    accel = 40,
    gravity = 22,
    jumpSpeed = 9,
    planeLock = 'xz',
    faceMovement = true,
  } = {}) {
    super();
    this.speed = speed;
    this.accel = accel;
    this.gravity = gravity;
    this.jumpSpeed = jumpSpeed;
    this.planeLock = planeLock;
    this.faceMovement = faceMovement;
    this.grounded = false;
    this._wish = new THREE.Vector3();
    this._coyote = 0;
  }

  update(dt, ctx) {
    const input = ctx.input;
    const go = this.object;
    const v = go.velocity;

    // Desired horizontal direction from input.
    let ix = input.axis(Keys.left, Keys.right);
    let iz = input.axis(Keys.up, Keys.down);
    if (this.planeLock === 'x') iz = 0;
    if (this.planeLock === 'z') ix = 0;

    this._wish.set(ix, 0, iz);
    if (this._wish.lengthSq() > 1) this._wish.normalize();

    // Accelerate toward target horizontal velocity.
    const targetX = this._wish.x * this.speed;
    const targetZ = this._wish.z * this.speed;
    v.x = approach(v.x, targetX, this.accel * dt);
    v.z = approach(v.z, targetZ, this.accel * dt);

    // Gravity + jump with a little coyote time.
    this._coyote = this.grounded ? 0.1 : Math.max(0, this._coyote - dt);
    v.y -= this.gravity * dt;
    if (input.wasPressed('Space') && this._coyote > 0) {
      v.y = this.jumpSpeed;
      this._coyote = 0;
    }

    // Integrate.
    go.position.x += v.x * dt;
    go.position.y += v.y * dt;
    go.position.z += v.z * dt;

    // Resolve against static colliders.
    const flags = resolveAgainst(go, ctx.scene.colliders);
    this.grounded = flags.grounded;

    // Face the direction of travel.
    if (this.faceMovement) {
      const horiz = Math.hypot(v.x, v.z);
      if (horiz > 0.5) {
        const targetYaw = Math.atan2(v.x, v.z);
        go.rotation.y = lerpAngle(go.rotation.y, targetYaw, 1 - Math.exp(-12 * dt));
      }
    }

    // Failsafe: respawn if the player falls out of the world.
    if (go.position.y < -25) {
      go.position.set(0, 3, 0);
      v.set(0, 0, 0);
    }
  }
}

function approach(value, target, maxDelta) {
  if (value < target) return Math.min(value + maxDelta, target);
  return Math.max(value - maxDelta, target);
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}
