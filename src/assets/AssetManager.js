import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TextureLoader } from 'three';

/**
 * Loads and caches EXTERNAL assets (the optional path).
 *
 * The environment ships self-made procedural assets by default, but when you
 * want higher-fidelity content you can drop free assets into `public/assets/`
 * and load them here. Good sources of CC0 / free assets:
 *   - https://kenney.nl/assets            (CC0 game art, models, audio)
 *   - https://poly.pizza                  (CC0 / CC-BY low-poly models)
 *   - https://polyhaven.com               (CC0 HDRIs, textures, models)
 *   - https://opengameart.org             (mixed licenses — check each)
 *   - https://freesound.org               (audio, check license)
 *
 * Always verify each asset's license before shipping.
 *
 *   const assets = new AssetManager();
 *   const hero = await assets.loadModel('assets/hero.glb');
 *   const tex  = await assets.loadTexture('assets/brick.png');
 *
 * Pass an `onProgress(ratio, item)` callback to drive a loading screen.
 */
export class AssetManager {
  constructor({ basePath = '', onProgress = null } = {}) {
    this.basePath = basePath;
    this.cache = new Map();

    this.manager = new THREE.LoadingManager();
    if (onProgress) {
      this.manager.onProgress = (url, loaded, total) => {
        onProgress(total > 0 ? loaded / total : 1, url);
      };
    }

    this._gltf = new GLTFLoader(this.manager);
    this._texture = new TextureLoader(this.manager);
    this._audioLoader = new THREE.AudioLoader(this.manager);
  }

  _url(path) {
    return this.basePath ? `${this.basePath}/${path}` : path;
  }

  /** Loads a glTF/glb model. Resolves with the gltf.scene (a Group). */
  loadModel(path) {
    const url = this._url(path);
    if (this.cache.has(url)) return Promise.resolve(this.cache.get(url).clone());
    return new Promise((resolve, reject) => {
      this._gltf.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
            }
          });
          // Stash both the prototype and any animations for callers.
          root.userData.animations = gltf.animations || [];
          this.cache.set(url, root);
          resolve(root.clone());
        },
        undefined,
        (err) => reject(new Error(`Failed to load model "${url}": ${err.message || err}`))
      );
    });
  }

  /** Loads a texture with sane defaults (sRGB, repeat wrapping). */
  loadTexture(path, { srgb = true, repeat = 1 } = {}) {
    const url = this._url(path);
    if (this.cache.has(url)) return Promise.resolve(this.cache.get(url));
    return new Promise((resolve, reject) => {
      this._texture.load(
        url,
        (tex) => {
          if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeat, repeat);
          tex.anisotropy = 4;
          this.cache.set(url, tex);
          resolve(tex);
        },
        undefined,
        (err) => reject(new Error(`Failed to load texture "${url}": ${err.message || err}`))
      );
    });
  }

  /** Loads an audio buffer for use with THREE.Audio / PositionalAudio. */
  loadAudio(path) {
    const url = this._url(path);
    if (this.cache.has(url)) return Promise.resolve(this.cache.get(url));
    return new Promise((resolve, reject) => {
      this._audioLoader.load(
        url,
        (buffer) => {
          this.cache.set(url, buffer);
          resolve(buffer);
        },
        undefined,
        (err) => reject(new Error(`Failed to load audio "${url}": ${err.message || err}`))
      );
    });
  }

  /** Convenience: load many assets described as { key: {type, path, opts} }. */
  async loadAll(manifest) {
    const out = {};
    const entries = Object.entries(manifest);
    await Promise.all(
      entries.map(async ([key, spec]) => {
        if (spec.type === 'model') out[key] = await this.loadModel(spec.path);
        else if (spec.type === 'texture')
          out[key] = await this.loadTexture(spec.path, spec.opts);
        else if (spec.type === 'audio') out[key] = await this.loadAudio(spec.path);
        else throw new Error(`Unknown asset type "${spec.type}" for "${key}"`);
      })
    );
    return out;
  }

  dispose() {
    for (const v of this.cache.values()) {
      if (v.isTexture) v.dispose();
    }
    this.cache.clear();
  }
}
