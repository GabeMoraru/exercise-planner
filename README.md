# Exercise planner

Hypertrophy planner (Upper/Lower ×2), run as a Claude artifact.

- `index.html` + `css/` + `js/` – the app, no build step. Opens in any browser; saves to `localStorage` when not inside Claude.
- Inside Claude it uses the artifact `db` (one doc `cfg`, one per session `s_<date>_<tpl>`).

## Exercise demonstrations

`js/form.js` owns the exercise poses, camera presets, orbit controls and movement guides. `js/studio.js` poses the athlete and builds the equipment. The main view uses `js/gpu.js` for WebGL when available. A software renderer draws small previews and handles browsers without WebGL. All assets ship with the app.

The anatomical model, grip inset, equipment and movement guides share 3D exercise landmarks in both presets and during rotation. Each demonstration loops automatically at the exercise’s programmed tempo. No model downloads or asset generation are required.

## Development

```sh
npm install && npm run test:install   # Playwright + Chromium, dev only
npm run check                         # files load in order, scripts parse as one
npm test                              # every test/*.js; or run one: node test/form.js
```

Open `index.html` directly in a browser to use the app. Publishing ships only `index.html`, `css/` and `js/`.
