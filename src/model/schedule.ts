// @ts-nocheck
import {add, dow, monday, today} from '../lib/dates.ts';
import {ORDER} from './data.ts';
import {blocks, microNo} from './plan.ts';
import {dayMode, doneList, gymFor, nextTpl, st} from './store.ts';
import {liveSession} from '../ui/views.ts';
// day modes: pref = lift; rest = rest, free for a make-up; off = rest, free only if turned on that week
const blocked = (d) => st.cfg.days?.[dow(d)]?.s === 'off';
function allowed(d) {
  if (st.cfg.skip[d]) return false;
  return !blocked(d) || !!st.cfg.on[d];
}
// calendar tap: workout -> no lift (that date only, workouts shift) -> auto (planner decides) ; a plain rest day -> forced workout
export function toggleDay(d, shown) {
  const c = st.cfg,
    wasForced = c.on[d];
  delete c.on[d];
  delete c.skip[d];
  if (shown === 'workout') c.skip[d] = 1;
  else if (shown === 'rest' && !wasForced) c.on[d] = 1;
} // a forced date that cannot fit (3rd in a row) shows as rest: a tap clears it
export const DEAD = 7; // rest days between mesocycles
export function plan(n = 8) {
  const trained = new Set(doneList().map((s) => s.date));
  const live = liveSession();
  let t = nextTpl(),
    cur = today(),
    out = [];
  if (live) {
    out.push(live);
    trained.add(live.date);
    t = ORDER[(ORDER.indexOf(live.tpl) + 1) % ORDER.length];
  }
  if (trained.has(today())) cur = add(cur, 1);
  const nd = doneList().length,
    starts = new Set(
      blocks()
        .filter((b) => b.gen)
        .map((b) => b.start),
    );
  const inWk = (x, m) => x >= m && x < add(m, 7),
    lift = (e) => dayMode(e) === 'pref' || !!st.cfg.on[e];
  for (let k = out.length; k < n; k++) {
    let best = null,
      score = 1e9;
    if (starts.has(nd + k)) {
      const last = k ? out[k - 1].date : doneList().at(-1)?.date;
      if (last && cur < add(last, DEAD + 1)) cur = add(last, DEAD + 1);
    }
    for (let j = 0; j < 8; j++) {
      const d = add(cur, j);
      if (!allowed(d) || trained.has(d)) continue;
      const forced = !!st.cfg.on[d]; // a forced date ignores the 4-a-week limit, never the 2-in-a-row one
      // forced dates still ahead (earlier unplaced ones could not be placed) count as workouts, so others shift around them
      const ahead = (x) => x > d && !!st.cfg.on[x] && allowed(x) && !trained.has(x);
      let before = 0;
      while (before < 2 && trained.has(add(d, -before - 1))) before++;
      let after = 0;
      while (after < 2 && ahead(add(d, after + 1))) after++;
      if (before + after >= 2) continue;
      {
        const m = monday(d),
          wk = [0, 1, 2, 3, 4, 5, 6].map((i) => add(m, i));
        if (
          !forced &&
          doneList().filter((x) => inWk(x.date, m)).length +
            out.filter((x) => inWk(x.date, m)).length +
            wk.filter(ahead).length >=
            4
        )
          continue;
      }
      if (!lift(d)) continue;
      if (j < score) {
        score = j;
        best = d;
      }
    }
    if (!best) break;
    out.push({tpl: t, date: best, gym: gymFor(best), micro: microNo()});
    trained.add(best);
    cur = add(best, 1);
    t = ORDER[(ORDER.indexOf(t) + 1) % 4];
  }
  return out;
}
