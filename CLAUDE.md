# Notes for agents

- One file: `index.html`. Keep it dependency-free; no build step.
- Key consts: `EX` (exercises, `g` = muscle group), `TPL` (Meso 4 workouts), `BASE` (starting loads), `M4`.
- Blocks are auto-planned: `blocks()` = M4 (ends at `cfg.m4len`, default 10) + rotating `ROT` focus blocks of `LEN` micros, `AHEAD` planned. A block's `tpl` freezes in `cfg.frozen` on its first session. Sessions store `blk` + `micro`. `slotAt()` resolves sets and per-set RIR via `plan1()`.
- Exercise selection: `autoTpl()` fills each day's `ROLES` via `pickPair()`: options from `POOL[role]` (best first), A/B days on different `REG` regions/heads, avoiding the previous block's exercises. `VAR` expands an option into a per-gym preference list. Order: neck last, then 1°, 2°, other; compounds (`c:1`) first within a tier. Compounds never go below 0-1 RIR.
- Form: every `EX` key needs `HOW` (muscles, setup, cues; own words, repo is public) and a preset in `formView` (registered via `group`). `pose(key,u)` runs from stretch (0) to contraction (1). Both cameras and guides use the same 3D landmarks. Check both endpoints and the full rep in both views.
- Reps: `REPS(ex)` sets every slot's range in `slotAt`: 4-6 for everything except neck and abs (8-12).
- Prescription: strength = load × (1 + 0.025 × (reps + RIR)). RIR values: +1=-1, 0-1=0.5, 2-1=1.5.
- Gyms: `cfg.gyms` (≤3, each `eq` = ids from `EQ`, `db` = heaviest dumbbell). `EX[k].q` lists needed equipment (inner array = any of; `CBL` = either cable tower, `cable2` = dual tower only, for flys and the cable press). `dayEx()` resolves a day's slots per gym: first available preference (`VAR` lists), else a same-role fill-in (`ROLEX`) never repeated that day, else the slot is dropped. Logging pins the exercise in `s.ex`.
- Per-gym versions: `verOf(block,gym)` = each workout's exercises at that gym; fill-ins avoid the previous block's picks at that gym. `freezeVer()` stores them in `cfg.ver` on a block's first session. Families sheet (Exercises tab) is read-only.
- Location: only today's session can switch (`chooseGym`), locked after the first logged set. "Other gym" = one-off visit `cfg.visits['x_'+date]` (own equipment, own history, first sets estimated 10% under your gyms). Tests: `node test/gym.js`.
- New users get a setup screen and start at Mesocycle 1. A saved cfg without `gyms` is migrated by `norm()` to the original two gyms with `legacy:1` (Meso 4, `SEED`, `BASE`).
- Schedule: queue UA→LA→UB→LB; `cfg.days[dow]` = {g, s: pref (Lift: day permitted for lifting, with its gym) | rest/off (Recovery/Cardio)}; set in Schedule's Usual week grid. Sessions only land on permitted days (plus `cfg.on` dates), at most 2 days in a row and 4 per calendar week; a missed day just shifts the queue. 7-day dead week before each generated block. Schedule's month calendar sets per-date overrides: `cfg.skip` (off, red) and `cfg.on` (a recovery date made a lift day).
- Check: extract the `<script>` and run `node --check`. Scheduler regressions: `node test/schedule.js` (Playwright); add a case when fixing a scheduling bug.
- PRs opened by GabeMoraru auto-merge (`.github/workflows/auto-merge.yml`) once that check passes. Republishing the artifact is still a manual step.
- Publish: republish `index.html` to artifact slug `82db8d23-80ff-4cab-a019-1c035e03d23f` (capabilities db, user, ui).
- Keep UI text short.
