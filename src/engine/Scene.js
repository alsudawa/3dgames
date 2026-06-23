import * as THREE from 'three';

/**
 * A game scene: owns a Three.js Scene, a list of GameObjects, and the
 * lifecycle that drives them. Subclass and override `onEnter(ctx)` to build
 * the world, `onUpdate(dt, ctx)` for scene-wide logic.
 */
export class Scene {
  constructor(name = 'Scene') {
    this.name = name;
    this.three = new THREE.Scene();
    this.objects = [];
    this.colliders = [];
    this.engine = null;
    this._pendingStart = [];
  }

  /** Adds a GameObject to the scene and queues its start() for next update. */
  add(gameObject) {
    gameObject.scene = this;
    this.three.add(gameObject.object3d);
    this.objects.push(gameObject);
    if (gameObject.aabbSize) this.colliders.push(gameObject);
    this._pendingStart.push(gameObject);
    return gameObject;
  }

  remove(gameObject) {
    gameObject.destroy();
  }

  /** Finds the first GameObject carrying a tag. */
  find(tag) {
    return this.objects.find((o) => o.hasTag(tag)) || null;
  }
  findAll(tag) {
    return this.objects.filter((o) => o.hasTag(tag));
  }

  // ---- Lifecycle hooks for subclasses ----
  onEnter(_ctx) {}
  onUpdate(_dt, _ctx) {}
  onExit() {}

  // ---- Internal driver ----
  _enter(ctx) {
    this.engine = ctx.engine;
    this.onEnter(ctx);
  }

  _update(dt, ctx) {
    // Start newly added objects.
    if (this._pendingStart.length) {
      const pending = this._pendingStart;
      this._pendingStart = [];
      for (const go of pending) go._start();
    }

    this.onUpdate(dt, ctx);

    for (const go of this.objects) {
      if (go.alive) go._update(dt, ctx);
    }

    // Reap destroyed objects.
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const go = this.objects[i];
      if (!go.alive) {
        go._dispose();
        this.objects.splice(i, 1);
        const ci = this.colliders.indexOf(go);
        if (ci !== -1) this.colliders.splice(ci, 1);
      }
    }
  }

  _exit() {
    this.onExit();
    for (const go of this.objects) go._dispose();
    this.objects.length = 0;
    this.colliders.length = 0;
  }
}
