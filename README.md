# Exercise planner

Hypertrophy planner (Upper/Lower ×2), run as a Claude artifact.

- `index.html` + `css/` + `js/` – the app, no build step. Opens in any browser; saves to `localStorage` when not inside Claude.
- Inside Claude it uses the artifact `db` (one doc `cfg`, one per session `s_<date>_<tpl>`).

## Exercise demonstrations

`js/form.js` owns the exercise poses, camera presets, orbit controls and movement guides. `js/studio.js` poses the athlete and builds the equipment. The main view uses `js/gpu.js` for WebGL when available. A software renderer draws small previews and handles browsers without WebGL. All assets ship with the app.

The robot is built directly from the exercise landmarks. The joint positions drive its shells, grip, equipment and overlays in both camera presets and during free rotation. No model downloads or asset generation are required.

Run `node test/form.js` with Playwright and Chromium installed to check the exercise views and controls.
