// Progression regression tests. Run: node test/progress.js (needs Playwright + Chromium).
// Reps, then load: a set that reached the top of its rep range last time gets more weight next time.
import {chromium} from 'playwright';
import open from './support/app.js';
import GYMS from './support/gyms.js';
const cfg = {
  days: [0, 1, 2, 3, 4, 5, 6].map((d) => ({g: [2, 3, 4].includes(d) ? 'work' : 'home', s: 'pref'})),
  gyms: GYMS,
  legacy: 1,
  on: {},
  skip: {},
  keep: {},
  steps: {},
  gym: {},
  setup: {},
  eqv: 2,
};
let fail = 0;
const check = (ok, name, info = '') => {
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '\n  ' + info));
};
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage();
  await p.clock.setFixedTime(new Date('2026-12-19T09:00:00'));
  await p.addInitScript((c) => localStorage.setItem('wp1', JSON.stringify({cfg: c, sess: {}})), cfg);
  await open(p, 400);
  const rx = async (prev) =>
    p.evaluate((prev) => {
      const st = T.st,
        s = {id: 't', tpl: 'UB', date: '2026-12-19', gym: 'home', log: {}, blk: 'm4', micro: 9};
      const i = st.cfg.legacy ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((i) => T.exAt(s, i) === 'kelsoH') : 0,
        ex = T.exAt(s, i);
      st.sess.h = {
        id: 'h',
        tpl: 'UB',
        date: '2026-12-16',
        gym: 'home',
        done: true,
        blk: 'm4',
        micro: 8,
        ex: {[i]: ex},
        log: {['UB:' + i]: [prev]},
      };
      T.clearStationIndex();
      return {ex, range: T.slotAt(s, i).range, ...T.prescribe(s, i, 0)};
    }, prev);
  // Gabe's case: Kelso shrug 230 x 6 @ 0-1 last time, 1 RIR this week
  let r = await rx({load: 230, reps: 6, rir: 0.5});
  check(r.ex === 'kelsoH' && r.range[1] === 6, 'case uses the Kelso shrug at 4-6', JSON.stringify(r));
  check(
    r.load > 230 && r.reps >= 4 && /add weight/.test(r.why),
    'top of range last time adds weight',
    JSON.stringify(r),
  );
  r = await rx({load: 230, reps: 5, rir: 1});
  check(r.load === 230 && r.reps === 6, 'below the top: same weight, one more rep', JSON.stringify(r));
  r = await rx({load: 230, reps: 6, rir: 2});
  check(r.load > 230, 'top of range with reps to spare adds weight', JSON.stringify(r));
  await b.close();
  process.exit(fail ? 1 : 0);
})();
