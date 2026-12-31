# Muhammad Abdullah, portfolio

**Live site:** https://thecipher-dev.github.io/

A dark page with a portrait made of moving dots and five projects, shown one at a time. Each project has a 3D scene that explains it in three steps.

## Preview locally

The site is static and needs no build step. From the repository root, start a local server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local portfolio](http://127.0.0.1:8000/) and select **View work** to check the five projects. Keep the server running while you browse. Press Ctrl+C to stop it.

## Project files

- `index.html`: text, biography and contact links.
- `app.js`: projects, links, step captions, text animations and the tour.
- `style.css`: layout and colors.
- `scene.js`, `portrait.js`, `portrait.png`: the dot portrait.
- `projects3d.js`: the five 3D scenes. `handmesh.js` and `babymesh.js` hold the hand and baby models, taken from the MakeHuman base mesh (CC0). `tools/` holds the scripts that made them.
- `AeroGuard-AI/`: redirects from an old address to TurbineWatch.

Three.js r180 loads from jsDelivr and the fonts from Google Fonts. If 3D is not available, each project shows a picture instead.

The values in the FetalGuard scene and the traces in the TurbineWatch scene are examples, not results.

The earlier versions are in this repository's history: the page with drifting tags at commit `960c80d`, and the stone hand at `8fb0af3`.
