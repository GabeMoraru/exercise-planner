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
      const st = T.store,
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
  // a station whose only history is its BASE seed keeps that seed as "last time" once today's session logs there
  r = await p.evaluate(() => {
    const st = T.store;
    delete st.sess.h;
    const s = {id: 't', tpl: 'UB', date: '2026-12-19', gym: 'home', log: {}, blk: 'm4', micro: 9};
    const i = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((i) => T.exAt(s, i) === 'kelsoH'),
      station = 'kelsoH@home';
    const before = T.prevEntry(station, 0, 't');
    st.sess.t = {...s, log: {['UB:' + i]: [{load: 240, reps: 5, rir: 1}]}};
    const after = T.prevEntry(station, 0, 't'),
      shown = T.exHistory(station, 't');
    delete st.sess.t;
    return {before, after, shown};
  });
  check(
    r.before?.load === 230 && r.after?.load === 230,
    "BASE stays last time after today's first set",
    JSON.stringify(r),
  );
  check(
    r.shown.length === 1 && r.shown[0].base,
    "history without today's session falls back to BASE",
    JSON.stringify(r),
  );
  await b.close();
  process.exit(fail ? 1 : 0);
})();
