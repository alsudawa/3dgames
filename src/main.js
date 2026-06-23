import { Engine } from './engine/Engine.js';
import { DemoScene } from './scenes/DemoScene.js';

/**
 * Entry point: boots the engine, loads the demo scene, and starts the loop.
 *
 * The demo uses only self-made procedural assets, so there's nothing to
 * download — the loading screen hides as soon as the first frame is ready.
 * To build your own game, replace DemoScene with your own Scene subclass.
 */
function boot() {
  const container = document.getElementById('app');
  const engine = new Engine({ container });

  engine.setScene(new DemoScene());
  engine.start();

  // Hide the loading overlay once we're running.
  requestAnimationFrame(() => {
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('hidden');
  });

  // Expose for debugging in the console.
  window.__engine = engine;
}

boot();
