import * as THREE from 'three';

/**
 * Self-made ("own") assets generated entirely in code — no external files.
 * This is the DEFAULT asset source for the environment: geometries, canvas
 * textures, and materials are produced procedurally so a game can ship
 * without downloading anything.
 *
 * Every helper returns plain Three.js objects you can drop into a scene.
 */

// ---------------------------------------------------------------------------
// Canvas-based textures (drawn at runtime, then uploaded to the GPU)
// ---------------------------------------------------------------------------

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
}

function finishTexture(canvas, { repeat = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** A simple seeded RNG so generated assets are deterministic. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Checkerboard texture — great for floors and quick prototyping. */
export function checkerTexture({
  size = 512,
  squares = 8,
  colorA = '#3a4151',
  colorB = '#2b303c',
  repeat = 1,
} = {}) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const step = size / squares;
  for (let y = 0; y < squares; y++) {
    for (let x = 0; x < squares; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * step, y * step, step, step);
    }
  }
  return finishTexture(canvas, { repeat });
}

/** Subtle value-noise texture for organic surfaces (ground, walls). */
export function noiseTexture({
  size = 256,
  base = '#444b5a',
  contrast = 28,
  seed = 1,
  repeat = 1,
} = {}) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed);
  const baseColor = new THREE.Color(base);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const n = (rng() - 0.5) * 2 * contrast;
    img.data[i * 4 + 0] = clamp255(baseColor.r * 255 + n);
    img.data[i * 4 + 1] = clamp255(baseColor.g * 255 + n);
    img.data[i * 4 + 2] = clamp255(baseColor.b * 255 + n);
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finishTexture(canvas, { repeat });
}

/** A soft radial gradient sprite, useful as a particle or light glow. */
export function glowTexture({ size = 128, color = '#ffd27f' } = {}) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function clamp255(v) {
  return Math.max(0, Math.min(255, v)) | 0;
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

export function standardMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({
    roughness: 0.8,
    metalness: 0.05,
    ...opts,
  });
}

// ---------------------------------------------------------------------------
// Meshes / prefabs (own assets, built from primitives)
// ---------------------------------------------------------------------------

/** Flat ground plane with a generated texture and receive-shadow enabled. */
export function ground({
  size = 60,
  texture = checkerTexture({ repeat: 16 }),
  color = 0xffffff,
} = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = standardMaterial({ map: texture, color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/** A box prop / platform / wall. Casts and receives shadows. */
export function block({
  width = 1,
  height = 1,
  depth = 1,
  color = 0x6c7a96,
  texture = null,
} = {}) {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = standardMaterial({ color, map: texture });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * A stylised low-poly character built from primitives — the default
 * "own asset" player avatar. Returns a Group with a small bob animation
 * helper attached via userData.
 */
export function character({ color = 0x4fc3f7, accent = 0xffffff } = {}) {
  const group = new THREE.Group();
  const bodyMat = standardMaterial({ color, roughness: 0.55, metalness: 0.1 });
  const accentMat = standardMaterial({ color: accent, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.5, 6, 12), bodyMat);
  body.position.y = 0.6;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), bodyMat);
  head.position.y = 1.35;
  head.castShadow = true;
  group.add(head);

  // Eyes (accent) so the avatar has a clear facing direction (+Z).
  const eyeGeo = new THREE.SphereGeometry(0.05, 8, 8);
  for (const dx of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(eyeGeo, accentMat);
    eye.position.set(dx, 1.4, 0.24);
    group.add(eye);
  }

  group.castShadow = true;
  return group;
}

/** A collectible coin/gem that spins; pair with a rotate component. */
export function collectible({ color = 0xffd54f } = {}) {
  const geo = new THREE.OctahedronGeometry(0.3, 0);
  const mat = standardMaterial({
    color,
    roughness: 0.2,
    metalness: 0.6,
    emissive: new THREE.Color(color).multiplyScalar(0.25),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Low-poly stylised tree from a cone + cylinder. */
export function tree({ trunk = 0x6d4c41, leaves = 0x66bb6a } = {}) {
  const group = new THREE.Group();
  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.8, 6),
    standardMaterial({ color: trunk })
  );
  trunkMesh.position.y = 0.4;
  trunkMesh.castShadow = true;
  group.add(trunkMesh);

  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.6 - i * 0.12, 0.7, 7),
      standardMaterial({ color: leaves })
    );
    cone.position.y = 0.9 + i * 0.45;
    cone.castShadow = true;
    group.add(cone);
  }
  return group;
}
