import * as THREE from 'three';
import { Time } from './Time.js';
import { Input } from './Input.js';

/**
 * The runtime: owns the renderer, the active camera, the game loop, and the
 * active scene. Designed for both 3D and 2.5D games — pick a perspective or
 * orthographic camera and an appropriate camera controller component.
 *
 *   const engine = new Engine({ container: document.getElementById('app') });
 *   engine.setScene(new MyScene());
 *   engine.start();
 */
export class Engine {
  constructor({
    container = document.body,
    clearColor = 0x10131a,
    pixelRatioCap = 2,
    shadows = true,
  } = {}) {
    this.container = container;
    this.time = new Time();
    this.input = new Input(window);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatioCap));
    this.renderer.setClearColor(clearColor, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    if (shadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(this.renderer.domElement);

    // A sensible default camera; scenes typically replace or reposition it.
    this.camera = new THREE.PerspectiveCamera(
      55,
      this._aspect(),
      0.1,
      1000
    );
    this.camera.position.set(0, 6, 10);
    this.camera.lookAt(0, 0, 0);

    this.scene = null;
    this.running = false;
    this._raf = 0;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  _aspect() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return w / h;
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    if (cam.isPerspectiveCamera) {
      cam.aspect = w / h;
    } else if (cam.isOrthographicCamera) {
      // Keep a fixed vertical view size, adjust horizontally.
      const halfH = (cam.top - cam.bottom) / 2;
      const halfW = halfH * (w / h);
      cam.left = -halfW;
      cam.right = halfW;
    }
    cam.updateProjectionMatrix();
  }

  setScene(scene) {
    const ctx = this._ctx();
    if (this.scene) this.scene._exit();
    this.scene = scene;
    scene._enter(ctx);
    return scene;
  }

  _ctx() {
    return {
      engine: this,
      time: this.time,
      input: this.input,
      scene: this.scene,
      renderer: this.renderer,
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.time._last = performance.now() / 1000;
    const loop = () => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);
      this._frame();
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  _frame() {
    const dt = this.time.tick();
    const ctx = this._ctx();
    if (this.scene) {
      this.scene._update(dt, ctx);
      this.renderer.render(this.scene.three, this.camera);
    }
    this.input.lateUpdate();
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    this.input.dispose();
    if (this.scene) this.scene._exit();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
