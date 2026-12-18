/* Training blocks (mesocycles), their phases, and each workout slot's sets and per-set RIR. */
import {add} from '../lib/dates.ts';
import {EX, LADDER, M4} from './data.ts';
import {DEAD, plan} from './schedule.svelte.ts';
import {autoTpl, exAt, primaryExercise} from './select.svelte.ts';
import {doneList, store} from './store.svelte.ts';
import type {Block, DateKey, MuscleGroup, PlannedSession, Session, Slot, Templates} from './types.ts';

// auto plan: focus rotates each mesocycle; 12 micros = easy week + 10 + deload. A block's tpl freezes on its first session.
const ROTATION: {f1: MuscleGroup[]; f2: MuscleGroup[]}[] = [
  {f1: ['chest', 'back'], f2: ['delts', 'triceps']},
  {f1: ['quads', 'hams'], f2: ['calves', 'biceps']},
  {f1: ['delts', 'biceps', 'triceps'], f2: ['traps', 'chest']},
];
const AHEAD = 3,
  LEN = 12;

function computeBlocks(): Block[] {
  const legacy = store.cfg.legacy;
  const m4 = {...M4, len: store.cfg.m4len || 10};
  const out: Block[] = legacy ? [m4] : [];
  let start = legacy ? (m4.len - m4.startMicro + 1) * 4 : 0;
  const done = doneList().length;
  for (let k = 0; k < 40; k++) {
    const r = ROTATION[k % ROTATION.length],
      id = 'a' + (k + 1);
    const tpl: Templates = store.cfg.frozen?.[id] || autoTpl(r.f1, r.f2, out.at(-1)?.tpl);
    out.push({
      id,
      name: 'Mesocycle ' + ((legacy ? 5 : 1) + k),
      gen: 1,
      len: LEN,
      deload: true,
      f1: r.f1,
      f2: r.f2,
      start,
      startMicro: 1,
      tpl,
    });
    if (start > done && out.filter((b) => b.start > done).length >= AHEAD) break;
    start += LEN * 4;
  }
  return out;
}
const allBlocks = $derived.by(computeBlocks);
/** the current block and the planned ones ahead (Meso 4 first for the legacy setup) */
export const blocks = (): Block[] => allBlocks;
/** the block a session number (count of finished sessions) falls in */
export function blockAt(n: number): Block {
  let b = blocks()[0];
  blocks().forEach((x) => {
    if (x.start <= n) b = x;
  });
  return b;
}
export const curBlock = () => blockAt(doneList().length);
export const blockOf = (s: {blk?: string}) => blocks().find((b) => b.id === s.blk) || blocks()[0];
export const templatesOf = (s: {blk?: string}) => blockOf(s).tpl;
export const microOf = (b: Block, n: number) => (b.startMicro || 1) + Math.floor((n - b.start) / 4);
export const microNo = () => microOf(curBlock(), doneList().length);
/** the last session number in a block */
export const blockEnd = (b: Block) => b.start + (b.len - b.startMicro + 1) * 4 - 1;

/* generated blocks: sets + per-set RIR from microcycle */
export interface Phase {
  /** easy first week */
  acc?: 1;
  /** deload week */
  del?: 1;
  /** progress through the build weeks, 0..1 */
  p?: number;
  last?: boolean;
}
export function phase(b: Block, m: number): Phase {
  const T = b.len - (b.deload ? 1 : 0);
  if (m <= 1) return {acc: 1};
  if (b.deload && m >= b.len) return {del: 1};
  return {p: T > 2 ? (m - 2) / (T - 2) : 1, last: m >= T};
}
function setsAndRir(b: Block, m: number, sl: Slot) {
  const ph = phase(b, m),
    pr = sl.pri || 0,
    p = ph.p ?? 0;
  let n = pr ? 2 : 1;
  if (ph.acc || ph.del) n = 1;
  else if ((pr === 1 && p >= 0.4) || (pr === 2 && p >= 0.75)) n = Math.min(3, n + 1);
  const rir = [...Array(n)].map((_, k) => {
    if (ph.acc || ph.del) return 2;
    const top = 1 + Math.round(p * 3);
    let v = LADDER[Math.max(0, top - Math.min(1, n - 1 - k))];
    if (k === 0 && n > 1) v = Math.max(v, 1);
    const compound = sl.ex && EX[primaryExercise(sl)]?.c; // compounds stop at 0-1: failure there costs too much fatigue
    if (k === n - 1 && pr === 1 && ph.last && !compound) v = -1;
    if (compound) v = Math.max(v, 0.5);
    return v;
  });
  return {n, rir};
}
// reps: 4-6 for everything except neck and core, which stay at 8-12 (never that heavy)
export const REPS = (ex: string | null | undefined): [number, number] | null =>
  !ex || !EX[ex] ? null : EX[ex].g === 'neck' || EX[ex].g === 'abs' ? [8, 12] : [4, 6];
/** a session's slot with this week's sets, RIR targets and rep range */
export function slotAt(s: Session | PlannedSession, i: number): Slot {
  const sl = baseSlot(s, i);
  if (!sl) return sl;
  const r = REPS(exAt(s, i));
  return r ? {...sl, range: r} : sl;
}
function baseSlot(s: Session | PlannedSession, i: number): Slot {
  const b = blockOf(s),
    sl = b.tpl[s.tpl].slots[i];
  if (!b.gen || !sl) return sl;
  const {n, rir} = setsAndRir(b, s.micro || microOf(b, doneList().length), sl);
  return sl.sides ? {...sl, sets: n * 2, rir: rir.flatMap((v) => [v, v])} : {...sl, sets: n, rir};
}

export interface TimelineEntry {
  b: Block;
  /** first and last session dates */
  a?: DateKey;
  z?: DateKey;
  /** the dead week after the block */
  dead: [DateKey, DateKey] | null;
}
/** the current and upcoming blocks with their dates, and the dead week after each */
export function timeline(): TimelineEntry[] {
  const d = doneList(),
    bl = blocks().filter((b) => blockEnd(b) >= d.length),
    p = plan(Math.max(1, blockEnd(bl.at(-1) as Block) - d.length + 1));
  const at = (i: number): DateKey | undefined => (i < d.length ? d[i].date : p[i - d.length]?.date);
  return bl.map((b, i) => {
    const end = at(blockEnd(b));
    return {b, a: at(b.start), z: end, dead: i < bl.length - 1 && end ? [add(end, 1), add(end, DEAD)] : null};
  });
}

/** a planned workout as a session, n workouts after the next one, for showing its exercises and targets */
export function preview(x: PlannedSession, n = 0): Session {
  const d = doneList().length + n,
    b = blockAt(d);
  return {id: 'preview', ...x, log: {}, blk: b.id, micro: microOf(b, d)};
}
