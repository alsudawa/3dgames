# Three.js Game Environment

A small, reusable environment for building **2.5D and 3D browser games** with
[Three.js](https://threejs.org/). It ships **self-made procedural assets** by
default (geometry, canvas textures, and materials generated in code — nothing
to download) and includes an optional loader for bringing in **external free
assets** when you want higher fidelity.

The repository includes a playable 2.5D demo: a low-poly character that runs,
jumps across procedurally-built platforms, and collects spinning gems — all
built from code-generated assets.

## Quick start

```bash
npm install
npm run dev      # start the dev server (opens http://localhost:5173)
npm run build    # production build into dist/
npm run preview  # preview the production build
```

**Controls:** `WASD` / arrows to move, `Space` to jump, mouse drag to orbit the
camera, wheel to zoom.

## Project layout

```
src/
├── main.js                       # entry point — boots the engine + demo
├── engine/
│   ├── Engine.js                 # renderer, camera, game loop, scene host
│   ├── Scene.js                  # scene graph + GameObject lifecycle
│   ├── GameObject.js             # node wrapper + component container
│   ├── Component.js              # base class for behaviours
│   ├── Input.js                  # keyboard + pointer with edge detection
│   ├── Time.js                   # clamped delta timing
│   └── Collision.js              # lightweight AABB collision helpers
├── assets/
│   ├── ProceduralAssets.js       # DEFAULT: self-made assets (code-generated)
│   └── AssetManager.js           # OPTIONAL: load external GLTF/texture/audio
├── components/
│   ├── PlatformerController.js   # 2.5D / 3D character movement + jumping
│   ├── OrbitFollowCamera.js      # follow + orbit camera
│   └── Spin.js                   # spin / bob behaviour
└── scenes/
    └── DemoScene.js              # the playable 2.5D demo
public/assets/                    # drop external free assets here
```

## Core concepts

The engine uses a small **GameObject + Component** model. A `GameObject` wraps a
Three.js `Group` and holds a list of `Component`s, each with `start()`,
`update(dt, ctx)`, and `onDestroy()` hooks. A `Scene` owns the objects and drives
their lifecycle. The `Engine` owns the renderer, camera, input, and the loop.

```js
import { Engine } from './engine/Engine.js';
import { Scene } from './engine/Scene.js';
import { GameObject } from './engine/GameObject.js';
import { Component } from './engine/Component.js';
import * as Proc from './assets/ProceduralAssets.js';

class MyScene extends Scene {
  onEnter() {
    const box = new GameObject('box');
    box.setMesh(Proc.block({ color: 0xff8844 }));
    box.add(new (class extends Component {
      update(dt) { this.object.rotation.y += dt; }
    })());
    this.add(box);
  }
}

const engine = new Engine({ container: document.getElementById('app') });
engine.setScene(new MyScene());
engine.start();
```

## 2.5D vs 3D

The same controller works for both — the difference is camera and movement
constraints:

- **3D / top-down:** perspective camera, `PlatformerController({ planeLock: 'xz' })`.
- **2.5D side-scroller:** fix the camera yaw with `OrbitFollowCamera({ yaw: 0 })`
  (don't orbit) and lock movement with `PlatformerController({ planeLock: 'x' })`.
- **Isometric:** orthographic camera (swap `Engine`'s camera) with a fixed yaw
  and pitch.

## Self-made assets (default)

`ProceduralAssets.js` generates everything in code, so games run with zero
downloads. Helpers include `ground()`, `block()`, `character()`, `tree()`,
`collectible()`, plus canvas textures (`checkerTexture`, `noiseTexture`,
`glowTexture`) and a deterministic RNG (`mulberry32`). Extend this file to grow
your own asset library.

## Using external assets (optional)

When you want higher-fidelity content, drop free / CC0 assets into
`public/assets/` and load them with `AssetManager`:

```js
import { AssetManager } from './assets/AssetManager.js';

const assets = new AssetManager({
  onProgress: (ratio) => console.log(`${(ratio * 100) | 0}%`),
});

const { hero, brick } = await assets.loadAll({
  hero:  { type: 'model',   path: 'assets/hero.glb' },
  brick: { type: 'texture', path: 'assets/brick.png', opts: { repeat: 4 } },
});

myGameObject.setMesh(hero);
```

Recommended free sources (verify each license before shipping):

- [Kenney](https://kenney.nl/assets) — CC0 models, sprites, audio, UI
- [Poly Pizza](https://poly.pizza) — CC0 / CC-BY low-poly models
- [Poly Haven](https://polyhaven.com) — CC0 HDRIs, textures, models
- [OpenGameArt](https://opengameart.org) — mixed licenses
- [Freesound](https://freesound.org) — audio

See `public/assets/README.md` for details.

## License

MIT
