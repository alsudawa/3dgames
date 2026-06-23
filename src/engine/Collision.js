import * as THREE from 'three';

/**
 * Lightweight axis-aligned bounding-box helpers for arcade-style games.
 * Not a physics engine — just enough to stand on platforms and bump walls.
 *
 * A "collider" here is any GameObject with an `aabbSize` (half-extents)
 * whose box is centred on its world position.
 */

const _a = new THREE.Box3();
const _b = new THREE.Box3();

export function boxOf(gameObject, out = new THREE.Box3()) {
  const p = gameObject.object3d.position;
  const h = gameObject.aabbSize;
  out.min.set(p.x - h.x, p.y - h.y, p.z - h.z);
  out.max.set(p.x + h.x, p.y + h.y, p.z + h.z);
  return out;
}

export function intersects(aGO, bGO) {
  return boxOf(aGO, _a).intersectsBox(boxOf(bGO, _b));
}

/**
 * Resolves `mover` against a list of static `colliders`, axis by axis, and
 * returns flags describing the contacts. Mutates mover position + velocity.
 *
 * Movement should already be applied as a desired delta before calling, OR
 * pass the delta and let this integrate per-axis (sweep) — here we expect
 * the caller to integrate, then resolve overlaps (cheap & stable for arcade).
 */
export function resolveAgainst(mover, colliders) {
  const flags = { grounded: false, ceiling: false, wallX: false, wallZ: false };
  if (!mover.aabbSize) return flags;

  for (const c of colliders) {
    if (c === mover || !c.aabbSize) continue;
    boxOf(mover, _a);
    boxOf(c, _b);
    if (!_a.intersectsBox(_b)) continue;

    // Compute overlap on each axis; push out along the smallest one.
    const overlapX =
      Math.min(_a.max.x, _b.max.x) - Math.max(_a.min.x, _b.min.x);
    const overlapY =
      Math.min(_a.max.y, _b.max.y) - Math.max(_a.min.y, _b.min.y);
    const overlapZ =
      Math.min(_a.max.z, _b.max.z) - Math.max(_a.min.z, _b.min.z);

    const min = Math.min(overlapX, overlapY, overlapZ);
    const pos = mover.object3d.position;

    if (min === overlapY) {
      if (pos.y > c.object3d.position.y) {
        pos.y += overlapY;
        flags.grounded = true;
      } else {
        pos.y -= overlapY;
        flags.ceiling = true;
      }
      if (mover.velocity) mover.velocity.y = 0;
    } else if (min === overlapX) {
      pos.x += pos.x > c.object3d.position.x ? overlapX : -overlapX;
      if (mover.velocity) mover.velocity.x = 0;
      flags.wallX = true;
    } else {
      pos.z += pos.z > c.object3d.position.z ? overlapZ : -overlapZ;
      if (mover.velocity) mover.velocity.z = 0;
      flags.wallZ = true;
    }
  }
  return flags;
}
