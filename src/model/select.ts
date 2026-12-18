// @ts-nocheck
import {$} from '../lib/dom.ts';
import {BASE, EX, ORDER, STEP, TPL} from './data.ts';
import {TT, blkOf, blocks, phase, slotAt} from './plan.ts';
import {gymById, gyms, isVisit, st} from './store.ts';
import {motion} from '../ui/icons.ts';
import {gymName} from '../ui/views.ts';
/* ---------- prescription ---------- */
/* A slot's ex is one exercise, a preference list, or (older saves) {home,work}. The first one the gym's equipment
 allows wins; then another exercise for the same role; null if the gym can't train it. */
const cands = (x, g) =>
  typeof x === 'string' ? [x] : Array.isArray(x) ? x : [x[g], ...Object.values(x)].filter(Boolean);
export const ex0 = (sl) => cands(sl.ex)[0];
const hasEq = (G, r) => (Array.isArray(r) ? r.some((x) => G.eq.includes(x)) : G.eq.includes(r));
const avail = (ex, G) => (EX[ex].q || []).every((r) => hasEq(G, r));
function fillIn(x, G, used, avoid) {
  const e = EX[x],
    pool = [...(ROLEX[ROLEOF[x]] || []), ...Object.keys(EX).filter((k) => EX[k].g === e.g)],
    ok = (k) => !used.has(k) && avail(k, G) && !!EX[k].c === !!e.c;
  return pool.find((k) => ok(k) && !avoid?.has(k)) || pool.find(ok) || null;
}
// a day's slots resolve together so fill-ins never repeat an exercise already in that day
function dayEx(slots, g, avoid) {
  const G = gymById(g),
    cs = slots.map((sl) => cands(sl.ex, g));
  if (!G) return cs.map((c) => c[0]);
  const out = cs.map((c) => c.find((e) => avail(e, G)) || null),
    used = new Set(out);
  return out.map((x, i) => {
    if (x) return x;
    const f = fillIn(cs[i][0], G, used, avoid);
    used.add(f);
    return f;
  });
}
/* Each workout has one version per gym: what that gym's equipment allows. Fill-ins avoid what the previous block used
 at the same gym, so variation between mesocycles holds at every gym. A block's versions freeze on its first session;
 a frozen exercise the gym can no longer do falls back to the live pick. One-off visits are never frozen. */
export let _vc = null;
function verLive(b, g) {
  const bs = blocks(),
    pb = bs[bs.indexOf(b) - 1],
    avoid = isVisit(g) ? null : new Set(pb ? Object.values(verOf(pb, g)).flat() : []);
  return Object.fromEntries(Object.keys(b.tpl).map((d) => [d, dayEx(b.tpl[d].slots, g, avoid)]));
}
export function verOf(b, g) {
  if (!_vc) {
    _vc = new Map();
    queueMicrotask(() => (_vc = null));
  }
  const k = b.id + '@' + g;
  if (_vc.has(k)) return _vc.get(k);
  const f = isVisit(g) ? null : st.cfg.ver?.[b.id]?.[g],
    G = gymById(g);
  let live = null;
  const L = () => (live ??= verLive(b, g));
  const out =
    f && G
      ? Object.fromEntries(
          Object.keys(b.tpl).map((d) => [
            d,
            (f[d] || []).length === b.tpl[d].slots.length
              ? f[d].map((x, i) => (x && EX[x] && avail(x, G) ? x : L()[d][i]))
              : L()[d],
          ]),
        )
      : L();
  _vc.set(k, out);
  return out;
}
export function freezeVer(b) {
  let ch = 0;
  st.cfg.ver ??= {};
  const v = (st.cfg.ver[b.id] ??= {});
  gyms().forEach(({id}) => {
    if (!v[id]) {
      v[id] = verLive(b, id);
      ch = 1;
    }
  });
  _vc = null;
  return ch;
}
const sessEx = (s) => verOf(blkOf(s), s.gym)[s.tpl] || dayEx(TT(s)[s.tpl].slots, s.gym);
// exercise a session actually used for a slot (pinned when the first set is logged)
export const exAt = (s, i) => s.ex?.[i] || sessEx(s)[i];
export const stepOf = (key) => st.cfg.steps[key] ?? STEP[EX[key.split('@')[0]].eq];
const dbMax = (g) => gymById(g)?.db || 1e9;
export const strength = (l, r, i) => l * (1 + 0.025 * (r + i));
// Index once per saved change, rather than traversing every workout per row or keystroke.
export let stationIndex = null;
export function exHistory(key) {
  if (!stationIndex) {
    stationIndex = new Map();
    for (const s of Object.values(st.sess).sort((a, b) => a.date.localeCompare(b.date))) {
      const templates = TT(s);
      for (const [k, arr] of Object.entries(s.log || {})) {
        const [tpl, si] = k.split(':'),
          sl = templates[tpl]?.slots[+si],
          sets = arr.filter(Boolean);
        const ex = sl && (s.ex?.[si] || (tpl === s.tpl ? sessEx(s) : dayEx(templates[tpl].slots, s.gym))[+si]);
        if (!ex || !sets.length) continue;
        const station = ex + '@' + s.gym;
        if (!stationIndex.has(station)) stationIndex.set(station, []);
        stationIndex.get(station).push({date: s.date, sets, sid: s.id});
      }
    }
  }
  if (!stationIndex.has(key)) {
    const ex = key.split('@')[0];
    stationIndex.set(
      key,
      BASE.filter((b) => st.cfg.legacy && !isVisit(key.split('@')[1]) && b[1] === ex).map((b) => ({
        date: b[2],
        sets: b[3].map(([load, reps, rir]) => ({load, reps, rir})),
        base: 1,
      })),
    );
  }
  return stationIndex.get(key);
}
export function prevEntry(key, setIdx, beforeSid) {
  const h = exHistory(key).filter((e) => e.sid !== beforeSid);
  for (let i = h.length - 1; i >= 0; i--) {
    const x = h[i].sets[setIdx] || h[i].sets[0];
    if (x) return x;
  }
  return null;
}
function choose(S, t, lo, hi, step, L0, mx = 1e9) {
  const repsAt = (L) => Math.floor((S / L - 1) / 0.025 - t + 1e-6);
  let L = Math.min(L0, mx),
    r = repsAt(L),
    g = 0;
  while (r > hi && L + step <= mx && g++ < 20) {
    L += step;
    r = repsAt(L);
  }
  while (r < lo && L - step > 0 && g++ < 40) {
    L -= step;
    r = repsAt(L);
  }
  return {load: Math.round(L * 10) / 10, reps: Math.max(lo, Math.min(L + step > mx ? hi + 4 : hi, r)), rir: t};
}
export function prescribe(sess, slotIdx, setIdx) {
  const slot = slotAt(sess, slotIdx),
    ex = exAt(sess, slotIdx),
    key = ex + '@' + sess.gym;
  const t = slot.rir[setIdx] ?? slot.rir[slot.rir.length - 1];
  const [lo, hi] = slot.range;
  const step = stepOf(key),
    mx = EX[ex].eq === 'db' ? dbMax(sess.gym) : 1e9;
  const todayLog = sess.log?.[sess.tpl + ':' + slotIdx] || [];
  const prior = slot.sides ? (setIdx > 1 ? todayLog[setIdx - 2] : null) : setIdx > 0 ? todayLog[setIdx - 1] : null;
  const last = prevEntry(key, setIdx, sess.id);
  if (prior) {
    const S0 = strength(prior.load, prior.reps, prior.rir) * 0.97;
    return {...choose(S0, t, lo, hi, step, prior.load, mx), why: 'From your last set'};
  }
  const bk = blkOf(sess),
    ph = bk.gen ? phase(bk, sess.micro || 1) : {};
  if (last) {
    const S0 = strength(last.load, last.reps, last.rir) * (ph.acc ? 1 : ph.del ? 0.9 : 1.025);
    let p = choose(S0, t, lo, hi, step, last.load, mx);
    if (ph.acc || ph.del) return {...p, why: ph.acc ? 'Easy week: no push' : 'Deload: lighter', last};
    // reps, then load: once last time reached the top of the range, go up a step if the reps there still land in range
    if (last.reps >= hi && p.load <= last.load) {
      const q = choose(S0, t, lo, hi, step, last.load + step, mx);
      if (q.load > last.load) p = q;
    }
    let why =
      p.load > last.load
        ? 'Top of range hit: add weight'
        : p.load < last.load
          ? 'Lighter to stay in range'
          : 'Same weight, beat last time';
    if (t < last.rir && p.load === last.load) why = 'Harder RIR target this week';
    return {...p, why, last};
  }
  if (isVisit(sess.gym)) {
    // one-off gym: start 10% under your latest set at one of your gyms, and let today's sets correct it
    const src = gyms()
      .map(({id}) => ({id, e: exHistory(ex + '@' + id).at(-1)}))
      .filter((x) => x.e)
      .sort((a, b) => b.e.date.localeCompare(a.e.date))[0];
    if (src) {
      const x = src.e.sets[setIdx] || src.e.sets[0];
      return {
        ...choose(strength(x.load, x.reps, x.rir) * 0.9, t, lo, hi, step, x.load, mx),
        why: 'Estimate: 10% under ' + gymName(src.id),
      };
    }
  }
  return {
    load: null,
    reps: Math.min(hi, lo + 3),
    rir: Math.max(t, 1.5),
    why: 'First set on this machine. Choose a starting weight.',
    feeler: 1,
  };
}
export function verdict(cur, prev) {
  if (!prev) return null;
  const a = strength(cur.load, cur.reps, cur.rir),
    b = strength(prev.load, prev.reps, prev.rir);
  const q = a / b;
  return q > 1.004 ? 'up' : q < 0.99 ? 'down' : 'same';
}

/* ---------- ui helpers ---------- */
let tt;
export function toast(m) {
  const t = $('toast'); // a new message while one shows pops in again
  if (t.classList.contains('on') && t.textContent !== m)
    motion(
      t,
      [
        {scale: 0.9, opacity: 0.5},
        {scale: 1, opacity: 1},
      ],
      260,
    );
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 2200);
}
export function buzz(p) {
  try {
    navigator.vibrate && navigator.vibrate(p);
  } catch (e) {}
}
export const fmtL = (l) => (l == null ? '—' : Math.round(l * 10) / 10 + '');
export function slotsOf(s) {
  const {slots} = TT(s)[s.tpl];
  return slots
    .map((_, i) => ({sl: slotAt(s, i), i, ex: exAt(s, i)}))
    .filter(({sl, ex}) => ex && !(sl.ask && st.cfg.keep[ex.replace(/[MC]$/, '')] === 'drop'));
}
export function stations() {
  const out = new Map();
  blocks().forEach((b) =>
    gyms().forEach(({id: g}) =>
      Object.values(verOf(b, g))
        .flat()
        .forEach((ex) => {
          if (ex) out.set(ex + '@' + g, {ex, g});
        }),
    ),
  );
  for (const s of Object.values(st.sess))
    for (const i in s.ex || {}) out.set(s.ex[i] + '@' + s.gym, {ex: s.ex[i], g: s.gym});
  return [...out.entries()];
}
export function sparkPts(h, w = 90, hh = 34) {
  const ys = h.map((e) => {
    const x = e.sets[0];
    return strength(x.load, x.reps, x.rir);
  });
  if (ys.length < 2) return '';
  const mn = Math.min(...ys),
    mx = Math.max(...ys) || 1;
  return ys
    .map(
      (y, i) =>
        `${((i / (ys.length - 1)) * (w - 6) + 3).toFixed(1)},${(hh - 4 - (mx === mn ? 0.5 : (y - mn) / (mx - mn)) * (hh - 8)).toFixed(1)}`,
    )
    .join(' ');
}
const gOf = (sl) => EX[ex0(sl)].g;
function orderSlots(slots, f1, f2) {
  const pri = (sl) => (f1.includes(gOf(sl)) ? 1 : f2.includes(gOf(sl)) ? 2 : 0),
    rank = (p) => (p === 1 ? 0 : p === 2 ? 1 : 2);
  // a superset's second exercise rides along right after its partner, whatever the order
  const rides = (sl) => sl.sup && slots.some((x) => x.role === SUPER[sl.role]);
  return slots
    .filter((sl) => !rides(sl))
    .map((sl, i) => ({...sl, pri: pri(sl), i}))
    .sort(
      (a, b) =>
        (gOf(a) === 'neck') - (gOf(b) === 'neck') ||
        rank(a.pri) - rank(b.pri) ||
        !!EX[ex0(b)].c - !!EX[ex0(a)].c ||
        a.i - b.i,
    )
    .flatMap(({i, ...x}) => [
      x,
      ...slots.filter((y) => rides(y) && SUPER[y.role] === x.role).map((y) => ({...y, pri: pri(y)})),
    ]);
}
/* Supersets: role -> the role it follows with no rest. Kelso shrugs go straight after the row (same machine when the gym has it).
 The pair is set by role in the plan, so it holds through block rotation and per-gym swaps; it breaks only if a gym drops either one. */
const SUPER = {traps: 'rowH'};
const supAt = (slots, i) => {
  const sl = slots[i],
    p = slots[i - 1];
  return !!p && (sl.role ? SUPER[sl.role] === p.role : !!sl.sup);
};
// a session's screens: one exercise, or a superset pair [A,B]
export function pagesOf(s) {
  const sl = TT(s)[s.tpl].slots,
    out = [];
  slotsOf(s).forEach((x) => {
    const last = out.at(-1);
    if (last?.length === 1 && last[0].i === x.i - 1 && supAt(sl, x.i)) last.push(x);
    else out.push([x]);
  });
  return out;
}
// set order on a screen: A1, B1, A2, B2… for a pair
export function setSeq(pg) {
  const out = [],
    n = Math.max(...pg.map((x) => x.sl.sets));
  for (let k = 0; k < n; k++)
    pg.forEach((x, e) => {
      if (k < x.sl.sets) out.push({e, k});
    });
  return out;
}
/* Exercise selection for auto blocks.
 POOL lists each role's options, best first (machines, cables, supported = stability). REG tags the region or head each biases.
 pickPair() picks one option for the A day and one for the B day so that:
  - A and B hit different regions/heads (e.g. long + short head), so the week has no redundant movement,
  - nothing used in the previous block repeats when avoidable (variation between mesocycles, no normalization),
  - otherwise higher in the list wins. VAR expands an option into a preference list resolved per gym. */
const VAR = {
  rowTW: ['rowH', 'rowW', 'cableRow'],
  row90: ['row90', 'row90C'],
  ezPush: ['pushEZs', 'pushEZ'],
  kelso: ['kelsoH', 'kelsoW', 'smithShrug'],
  lat: ['latM', 'latC'],
  preach: ['preacher', 'elbowDB'],
  curlSL: ['curlS', 'curlL'],
  preachU: ['preacherU', 'cableCurl'],
  crunch: ['crunchM', 'crunchC'],
  // stable machines first; free-weight versions fill in where a gym lacks them
  incline: ['incline', 'smithInc', 'inclineDB', 'inclineBB'],
  convpress: ['convpress', 'cableChest', 'dbBench', 'bbBench'],
  smithInc: ['smithInc', 'inclineBB', 'inclineDB'],
  legpress: ['legpress', 'plateLP', 'hack'],
  legpressM: ['legpressM', 'plateLP', 'hack'],
  smithSquat: ['hack', 'smithSquat', 'plateLP'],
};
const ROLES = {
  U: ['chest', 'rowH', 'vert', 'traps', 'side', 'delt2', 'tri', 'bi', 'fore'],
  L: ['calves', 'quadI', 'hams', 'quadC', 'add', 'abs', 'wrist', 'neck'],
};
const POOL = {
  chest: ['incline', 'convpress', 'pecfly', 'smithInc', 'uniPecFly', 'cableFly'],
  rowH: ['rowTW', 'row90', 'cableRow', 'uniRow'],
  vert: ['pulldown', 'uniPull'],
  traps: ['kelso', 'smithShrug'],
  side: ['lat', 'latC', 'latDB'],
  delt2: ['revFly', 'shoulderPress', 'cableRear', 'frontraise'],
  tri: ['ohext', 'pushdown', 'crossExt', 'ezPush'],
  bi: ['preach', 'cableCurl', 'inclineCurl', 'preachU', 'elbowDB', 'dbcurl'],
  fore: ['revcurl'],
  calves: ['toepress', 'toepressB'],
  quadI: ['legext', 'legextU'],
  hams: ['curlSL', 'curlL'],
  quadC: ['legpressM', 'legpress', 'smithSquat'],
  add: ['adduct'],
  abs: ['crunch', 'crunchC'],
  wrist: ['wrist'],
  neck: ['neck'],
};
const REG = {
  incline: 'upper',
  smithInc: 'upper',
  cableFly: 'upper',
  convpress: 'mid',
  pecfly: 'mid',
  uniPecFly: 'mid',
  rowTW: 'mid back',
  cableRow: 'mid back',
  row90: 'upper back',
  uniRow: 'lats',
  pulldown: 'wide',
  pulldownN: 'neutral',
  uniPull: 'neutral',
  revFly: 'rear',
  cableRear: 'rear',
  shoulderPress: 'front',
  frontraise: 'front',
  ohext: 'long head',
  crossExt: 'lateral head',
  pushdown: 'lateral head',
  ezPush: 'lateral head',
  preach: 'short head',
  preachU: 'short head',
  elbowDB: 'short head',
  cableCurl: 'long head',
  inclineCurl: 'long head',
  dbcurl: 'both heads',
  curlSL: 'lengthened',
  curlL: 'shortened',
};
const SIDES = new Set(['toepress', 'legextU']);
// role of each exercise, for fill-ins when a gym lacks every listed option
export const ROLEX = {},
  ROLEOF = {};
Object.entries(POOL).forEach(([r, ps]) =>
  ps
    .flatMap((v) => VAR[v] || [v])
    .forEach((e) => {
      (ROLEX[r] ??= []).includes(e) || ROLEX[r].push(e);
      ROLEOF[e] ??= r;
    }),
);
ROLEX.chest.push('bbBench', 'dbBench', 'cableChest');
const optEx = (v) => (VAR[v] || [v]).filter((x) => EX[x]);
function pickPair(r, used) {
  const c = POOL[r].filter((v) => optEx(v).length),
    fresh = (v) => !optEx(v).some((x) => used.has(x));
  let best = [c[0], c[0]],
    bs = -1e9;
  c.forEach((a, i) =>
    c.forEach((b, j) => {
      const sc =
        (a === b ? -1 : REG[a] && REG[b] && REG[a] !== REG[b] ? 4 : 0) +
        (fresh(a) ? 2 : 0) +
        (a !== b && fresh(b) ? 2 : 0) -
        0.3 * (i + j);
      if (sc > bs) {
        bs = sc;
        best = [a, b];
      }
    }),
  );
  return best;
}
export function autoTpl(k, f1, f2, prev) {
  const used = new Set();
  Object.values(prev || {}).forEach((d) => d.slots.forEach((sl) => used.add(ex0(sl))));
  const pairs = {};
  Object.values(ROLES)
    .flat()
    .forEach((r) => (pairs[r] = pickPair(r, used)));
  const tpl = {};
  ORDER.forEach((d) => {
    const t = TPL[d].type,
      ab = d[1] === 'A' ? 0 : 1;
    const slots = ROLES[t].map((r) => {
      const v = pairs[r][ab],
        ex = optEx(v),
        e = EX[ex[0]],
        sd = SIDES.has(v);
      return {
        ex: ex.length > 1 ? ex : ex[0],
        role: r,
        sup: SUPER[r] ? 1 : undefined,
        reg: REG[v],
        range: r === 'neck' ? [6, 10] : e.c ? [5, 8] : [5, 10],
        rest: sd || r === 'neck' ? 90 : e.c ? 180 : 150,
        sides: sd ? 1 : undefined,
      };
    });
    tpl[d] = {name: TPL[d].name, type: t, slots: orderSlots(slots, f1, f2)};
  });
  return tpl;
}

// setters for state other modules change
export function clearStationIndex() {
  stationIndex = null;
}
export function clearVersionCache() {
  _vc = null;
}
