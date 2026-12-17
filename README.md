# Exercise planner

Hypertrophy planner (Upper/Lower ×2), run as a Claude artifact.

- `index.html` + `css/` + `js/` – the app, no build step. Opens in any browser; saves to `localStorage` when not inside Claude.
- Inside Claude it uses the artifact `db` (one doc `cfg`, one per session `s_<date>_<tpl>`).
