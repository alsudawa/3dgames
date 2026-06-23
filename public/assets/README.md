# External assets

Drop free / CC0 game assets here (models, textures, audio) and load them
through `AssetManager` (see `src/assets/AssetManager.js`).

This directory is served at runtime under the `assets/` URL, e.g. a file
`public/assets/hero.glb` is loaded with:

```js
const assets = new AssetManager();
const hero = await assets.loadModel('assets/hero.glb');
```

## Recommended free sources

| Source | License | Content |
| --- | --- | --- |
| [Kenney](https://kenney.nl/assets) | CC0 | Models, sprites, audio, UI |
| [Poly Pizza](https://poly.pizza) | CC0 / CC-BY | Low-poly models |
| [Poly Haven](https://polyhaven.com) | CC0 | HDRIs, textures, models |
| [OpenGameArt](https://opengameart.org) | mixed | Art & audio (check each) |
| [Freesound](https://freesound.org) | mixed | Audio (check each) |

Always verify the license of every asset before shipping.
