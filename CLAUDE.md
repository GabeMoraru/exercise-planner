# Notes for agents

- One file: `index.html`. Keep it dependency-free; no build step.
- Key consts: `EX` (exercises, `g` = muscle group), `TPL` (Meso 4 workouts), `BASE` (starting loads), `M4`.
- Blocks are auto-planned: `blocks()` = M4 (ends at `cfg.m4len`, default 10) + rotating `ROT` focus blocks of `LEN` micros, `AHEAD` planned. A block's `tpl` freezes in `cfg.frozen` on its first session. Sessions store `blk` + `micro`. `slotAt()` resolves sets and per-set RIR via `plan1()`.
- Exercise selection: `autoTpl(k)` fills each day's `ROLES` from `PAIRS[role][k % n]` ([A day, B day]); pairs rotate per block so movements change between mesocycles. `VAR` maps gym-specific picks. Order: neck last, then 1°, 2°, other; compounds (`c:1`) first within a tier.
- Form: every `EX` key needs `HOW` (muscles, setup, cues; own words, repo is public) and `DEMO` (stick-figure poses a=stretch, b=squeeze; `v:"t"` top view, `inset` for a top-view angle).
- Prescription: strength = load × (1 + 0.025 × (reps + RIR)). RIR values: +1=-1, 0-1=0.5, 2-1=1.5.
- Schedule: queue UA→LA→UB→LB; never 3 training days in a row; Tue–Thu = work gym, else home.
- Check: extract the `<script>` and run `node --check`.
- PRs opened by GabeMoraru auto-merge (`.github/workflows/auto-merge.yml`) once that check passes. Republishing the artifact is still a manual step.
- Publish: republish `index.html` to artifact slug `82db8d23-80ff-4cab-a019-1c035e03d23f` (capabilities db, user, ui).
- Keep UI text short.
