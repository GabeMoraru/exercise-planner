# Model rules

Loads when Claude reads a file here. No UI imports in `model/`.

## Planning

- Blocks: `blocks()` = M4 (`cfg.m4len`, default 10) + rotating `ROT` focus blocks of `LEN` micros, `AHEAD` planned. A block's `tpl` freezes in `cfg.frozen` on its first session. Sessions store `blk` + `micro`. `slotAt()` resolves sets and per-set RIR (`setsAndRir()`).
- Reps: `REPS(ex)` = 4-6, except neck and abs 8-12.
- Prescription: load × (1 + 0.025 × (reps + RIR)). RIR: +1=-1, 0-1=0.5, 2-1=1.5. At the top of the range last time, `prescribe` steps load up if reps stay in range. Test: `progress.js`.
- Selection: `autoTpl()` fills each day's `ROLES` via `pickPair()` from `POOL[role]` (best first). A/B days use different `REG` regions/heads; avoid the previous block's picks. `VAR` = per-gym preference list. Order: neck last, then 1°, 2°, other; compounds (`c:1`) first in a tier. Compounds never below 0-1 RIR.
- Supersets: `SUPER` maps a role to the role it follows with no rest (traps after rowH; Meso 4 uses `sup:1`). `orderSlots` keeps the pair adjacent, `pagesOf(s)` = screens (pair = [A,B]), `setSeq` = A1, B1, A2…. Pair breaks only if a gym drops either. UI: ONE card (`.ssCard` Today/plan, `.ssHead` session) with an A/B `ssPicker`. Test: `superset.js`.
- Schedule: queue UA→LA→UB→LB. `cfg.days[dow]` = {g, s: pref | rest/off}; Lift = permitted day with its gym. Sessions land only on permitted days (+ `cfg.on`), NEVER 3 days in a row (forced dates too), at most 4 per calendar week (forced may exceed). Earliest valid day wins; a missed day shifts the queue. 7-day dead week before each generated block. Calendar tap: workout → no lift (`cfg.skip`, that date) → auto; rest day → forced workout (`cfg.on`). Rest = planner may fill; No lift = never. Fixing a scheduling bug: add a case to `schedule.js`.

## Gyms

- `cfg.gyms` (≤3): `eq` ids from `EQ`, `db` = heaviest dumbbell. `EX[k].q` = needed equipment (inner array = any of; `CBL` = either tower, `cable2` = dual tower only).
- `dayEx()`: first available preference (`VAR`), else a same-role fill-in (`ROLEX`) not repeated that day, else dropped. Logging pins the exercise in `s.ex`.
- `verOf(block, gym)` = per-gym exercises; fill-ins avoid the previous block's picks there. `freezeVer()` stores them in `cfg.ver` on first session.
- Only today's session can switch gym (`chooseGym`); locked after the first set. "Other gym" = one-off `cfg.visits['x_'+date]` (own equipment and history; first sets estimated 10% under your gyms). Test: `gym.js`.
- New users start at Mesocycle 1 after setup. `cfg.onboarding` hides the tab bar through gym setup and Schedule; `goTo` clears it. Saved cfg with data but no `gyms` → legacy two gyms (`legacy:1`, Meso 4, `SEED`, `BASE`). Empty cfg stays empty.
