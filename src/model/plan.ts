// @ts-nocheck
import {EX, LADDER, M4} from './data.ts';
import {autoTpl, ex0, exAt} from './select.ts';
import {doneList, st} from './store.ts';
// auto plan: focus rotates each mesocycle; 12 micros = easy week + 10 + deload. A block's tpl freezes on its first session.
const ROT = [
  {f1: ['chest', 'back'], f2: ['delts', 'triceps']},
  {f1: ['quads', 'hams'], f2: ['calves', 'biceps']},
  {f1: ['delts', 'biceps', 'triceps'], f2: ['traps', 'chest']},
];
const AHEAD = 3,
  LEN = 12;
export let _bc = null;
export function blocks() {
  if (_bc) return _bc;
  queueMicrotask(() => (_bc = null));
  return (_bc = blocks0());
}
function blocks0() {
  const lg = st.cfg.legacy;
  M4.len = st.cfg.m4len || 10;
  const out = lg ? [M4] : [];
  let start = lg ? (M4.len - M4.startMicro + 1) * 4 : 0;
  const d = doneList().length;
  for (let k = 0; k < 40; k++) {
    const r = ROT[k % ROT.length],
      id = 'a' + (k + 1);
    const tpl = st.cfg.frozen?.[id] || autoTpl(k, r.f1, r.f2, out.at(-1)?.tpl);
    out.push({
      id,
      name: 'Mesocycle ' + ((lg ? 5 : 1) + k),
      gen: 1,
      len: LEN,
      deload: true,
      f1: r.f1,
      f2: r.f2,
      start,
      startMicro: 1,
      tpl,
    });
    if (start > d && out.filter((b) => b.start > d).length >= AHEAD) break;
    start += LEN * 4;
  }
  return out;
}
export function blockAt(n) {
  let b = blocks()[0];
  blocks().forEach((x) => {
    if (x.start <= n) b = x;
  });
  return b;
}
export const curBlock = () => blockAt(doneList().length);
export const blkOf = (s) => blocks().find((b) => b.id === s.blk) || blocks()[0];
export const TT = (s) => blkOf(s).tpl;
export const microOf = (b, n) => (b.startMicro || 1) + Math.floor((n - b.start) / 4);
export function microNo() {
  return microOf(curBlock(), doneList().length);
}
/* generated blocks: sets + per-set RIR from microcycle */
export function phase(b, m) {
  const T = b.len - (b.deload ? 1 : 0);
  if (m <= 1) return {acc: 1};
  if (b.deload && m >= b.len) return {del: 1};
  return {p: T > 2 ? (m - 2) / (T - 2) : 1, last: m >= T};
}
function plan1(b, m, sl) {
  const ph = phase(b, m),
    pr = sl.pri || 0;
  let n = pr ? 2 : 1;
  if (ph.acc || ph.del) n = 1;
  else if ((pr === 1 && ph.p >= 0.4) || (pr === 2 && ph.p >= 0.75)) n = Math.min(3, n + 1);
  const rir = [...Array(n)].map((_, k) => {
    if (ph.acc || ph.del) return 2;
    const top = 1 + Math.round(ph.p * 3);
    let v = LADDER[Math.max(0, top - Math.min(1, n - 1 - k))];
    if (k === 0 && n > 1) v = Math.max(v, 1);
    const comp = sl.ex && EX[ex0(sl)]?.c; // compounds stop at 0-1: failure there costs too much fatigue
    if (k === n - 1 && pr === 1 && ph.last && !comp) v = -1;
    if (comp) v = Math.max(v, 0.5);
    return v;
  });
  return {n, rir};
}
// reps: 4-6 for everything except neck and core, which stay at 8-12 (never that heavy)
const REPS = (ex) => (!EX[ex] ? null : EX[ex].g === 'neck' || EX[ex].g === 'abs' ? [8, 12] : [4, 6]);
export function slotAt(s, i) {
  const sl = slotAt0(s, i);
  if (!sl) return sl;
  const r = REPS(exAt(s, i));
  return r ? {...sl, range: r} : sl;
}
function slotAt0(s, i) {
  const b = blkOf(s),
    sl = b.tpl[s.tpl].slots[i];
  if (!b.gen || !sl) return sl;
  const {n, rir} = plan1(b, s.micro || microOf(b, doneList().length), sl);
  return sl.sides ? {...sl, sets: n * 2, rir: rir.flatMap((v) => [v, v])} : {...sl, sets: n, rir};
}

// setters for state other modules change
export function clearBlockCache() {
  _bc = null;
}
