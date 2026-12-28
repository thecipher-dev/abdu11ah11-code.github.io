# Muhammad Abdullah, portfolio

**Live site:** https://thecipher-dev.github.io/abdu11ah11-code.github.io/

A dark page with a portrait made of moving dots and five projects, shown one at a time. Each project has a 3D scene that explains it in three steps.

Static files, no build step. Open `index.html` through any web server.

- `index.html`: text, biography and contact links.
- `app.js`: projects, links, step captions, text animations and the tour.
- `style.css`: layout and colors.
- `scene.js`, `portrait.js`, `portrait.png`: the dot portrait.
- `projects3d.js`: the five 3D scenes. `handmesh.js` and `babymesh.js` hold the hand and baby models, taken from the MakeHuman base mesh (CC0). `tools/` holds the scripts that made them.
- `AeroGuard-AI/`: redirects from an old address to TurbineWatch.

Three.js r180 loads from jsDelivr and the fonts from Google Fonts. If 3D is not available, each project shows a picture instead.

The values in the FetalGuard scene and the traces in the TurbineWatch scene are examples, not results.

The earlier versions are in this repository's history: the page with drifting tags at commit `960c80d`, and the stone hand at `8fb0af3`.
