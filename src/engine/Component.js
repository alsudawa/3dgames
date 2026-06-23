/**
 * Base class for behaviours attached to a GameObject.
 *
 * Lifecycle (all optional to override):
 *   start()          - called once, after the object is added to a scene
 *   update(dt, ctx)  - called every frame; ctx = { time, input, scene, engine }
 *   onDestroy()      - called when the owning object is removed
 *
 * `this.object` is the owning GameObject, `this.object3d` its Three.js group.
 */
export class Component {
  constructor() {
    this.object = null;
    this.enabled = true;
  }

  get object3d() {
    return this.object ? this.object.object3d : null;
  }

  start() {}
  update(_dt, _ctx) {}
  onDestroy() {}
}
