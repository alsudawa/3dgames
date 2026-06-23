import * as THREE from 'three';

let _nextId = 1;

/**
 * A node in the game world: a Three.js Object3D wrapper that owns a list of
 * Components. Position/rotation/scale are proxied to the underlying group so
 * game code can stay framework-light.
 */
export class GameObject {
  constructor(name = 'GameObject') {
    this.id = _nextId++;
    this.name = name;
    this.object3d = new THREE.Group();
    this.object3d.name = name;
    this.components = [];
    this.scene = null;
    this.alive = true;
    this._started = false;
    // Optional simple-physics fields used by Collision helpers.
    this.velocity = new THREE.Vector3();
    this.aabbSize = null; // THREE.Vector3 half-extents, set by user if collidable
    this.tags = new Set();
  }

  get position() {
    return this.object3d.position;
  }
  get rotation() {
    return this.object3d.rotation;
  }
  get scale() {
    return this.object3d.scale;
  }

  addTag(tag) {
    this.tags.add(tag);
    return this;
  }
  hasTag(tag) {
    return this.tags.has(tag);
  }

  add(component) {
    component.object = this;
    this.components.push(component);
    if (this._started && typeof component.start === 'function') {
      component.start();
    }
    return component;
  }

  getComponent(type) {
    return this.components.find((c) => c instanceof type) || null;
  }

  /** Attaches a Three.js object (mesh, light, etc.) as visual content. */
  setMesh(object3d) {
    this.object3d.add(object3d);
    return this;
  }

  _start() {
    this._started = true;
    for (const c of this.components) c.start();
  }

  _update(dt, ctx) {
    for (const c of this.components) {
      if (c.enabled) c.update(dt, ctx);
    }
  }

  destroy() {
    this.alive = false;
  }

  _dispose() {
    for (const c of this.components) c.onDestroy();
    this.object3d.removeFromParent();
    disposeObject(this.object3d);
  }
}

/** Recursively frees geometries and materials to avoid GPU leaks. */
export function disposeObject(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        for (const key of Object.keys(m)) {
          const val = m[key];
          if (val && val.isTexture) val.dispose();
        }
        m.dispose();
      }
    }
  });
}
