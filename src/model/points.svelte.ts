/* Points: XP for showing up and logging, levels, the weekly target and the streak.
   XP never goes down and never depends on load, reps or RIR: an honest bad day must never cost points.
   Misses only cost the streak (and its bonus). Everything derives from finished sessions; a finished week's target
   freezes in cfg.weekTargets (settleWeeks) so a later change to the usual week leaves its result alone. */
import {today} from '../lib/clock.svelte.ts';
import {add, monday} from '../lib/dates.ts';
import {blockEnd, blocks} from './plan.svelte.ts';
import {DEAD} from './schedule.svelte.ts';
import {countSets} from './select.svelte.ts';
import {dayMode, doneList, isVisit, store} from './store.svelte.ts';
import type {DateKey, Session, SetEntry} from './types.ts';

/** XP per event, before the streak bonus */
export const POINTS = {
  set: 10,
  /** a set whose rest was cut short with Skip */
  setRestSkipped: 5,
  finish: 50,
  /** every prescribed set logged */
  allSets: 25,
  /** the week's target reached */
  week: 100,
  /** the last workout of a block */
  block: 300,
} as const;
/** workouts a week, when the usual week, the 2-in-a-row limit and deload weeks allow that many */
export const WEEK_TARGET = 4;
/** streak bonus: +10% per week on target, up to +50% */
export const STREAK_STEP = 0.1,
  STREAK_MAX_WEEKS = 5;
const LEVEL_XP = 500;

export const multiplierFor = (streak: number) => 1 + STREAK_STEP * Math.min(STREAK_MAX_WEEKS, streak);
/** XP at which a level starts: 0, 500, 1414, 2598, 4000… */
export const levelStart = (level: number) => Math.round(LEVEL_XP * (level - 1) ** 1.5);
export function levelOf(xp: number) {
  let level = 1;
  while (levelStart(level + 1) <= xp) level++;
  return level;
}

/* ---------- weeks ---------- */
/** hit: target reached; held: short, but only by announced skips (streak holds); missed: streak resets;
    rest: nothing to do (deload, no lift days); open: this week, target not reached yet */
export type WeekResult = 'hit' | 'held' | 'missed' | 'rest' | 'open';
export interface Week {
  monday: DateKey;
  target: number;
  /** the target with announced skips ("Can't train today?") taken out */
  excused: number;
  done: number;
  result: WeekResult;
  /** weeks on target in a row once this week counts */
  streak: number;
  /** the streak bonus this week's workouts earn (from the streak before it) */
  multiplier: number;
}

// the dead (deload) week after each block's last workout
const deadDays = $derived.by(() => {
  const done = doneList(),
    out = new Set<DateKey>();
  for (const b of blocks()) {
    const last = b.gen && b.start > 0 ? done[b.start - 1] : undefined;
    if (last) for (let i = 1; i <= DEAD; i++) out.add(add(last.date, i));
  }
  return out;
});
/** a day of a deload week (no target, no workouts) */
export const isDeadDay = (d: DateKey) => deadDays.has(d);
const liftDay = (d: DateKey) => dayMode(d) === 'pref' || !!store.cfg.on[d];
/* The most workouts the week could hold: lift days from the first workout on, outside deload, never 3 in a row
   (counting the end of the week before). Taking every open day unless it makes 3 in a row is the most there is. */
function capacity(week: DateKey, first: DateKey, trained: Set<DateKey>, withSkipped: boolean) {
  let run = trained.has(add(week, -1)) ? (trained.has(add(week, -2)) ? 2 : 1) : 0,
    n = 0;
  for (let i = 0; i < 7; i++) {
    const d = add(week, i),
      open = d >= first && !deadDays.has(d) && liftDay(d) && (withSkipped || !store.cfg.skip[d]);
    if (open && run < 2) {
      n++;
      run++;
    } else run = 0;
  }
  return Math.min(WEEK_TARGET, n);
}
const allWeeks = $derived.by(() => {
  const done = doneList(),
    first = done[0]?.date ?? today(),
    now = monday(today()),
    trained = new Set(done.map((s) => s.date)),
    doneIn = new Map<DateKey, number>();
  done.forEach((s) => doneIn.set(monday(s.date), (doneIn.get(monday(s.date)) ?? 0) + 1));
  const out: Week[] = [];
  let streak = 0;
  for (let m = monday(first); m <= now; m = add(m, 7)) {
    const [target, excused] = store.cfg.weekTargets?.[m] ?? [
        capacity(m, first, trained, true),
        capacity(m, first, trained, false),
      ],
      count = doneIn.get(m) ?? 0,
      multiplier = multiplierFor(streak);
    const result: WeekResult =
      target === 0
        ? 'rest'
        : count >= target
          ? 'hit'
          : m === now
            ? 'open'
            : excused < target && count >= excused
              ? 'held'
              : 'missed';
    if (result === 'hit') streak++;
    else if (result === 'missed') streak = 0;
    out.push({monday: m, target, excused, done: count, result, streak, multiplier});
  }
  return out;
});
/** every week from the first workout's to this one, oldest first */
export const weeks = (): Week[] => allWeeks;

/** Freezes the targets of finished weeks; true if any changed (then save cfg). */
export function settleWeeks(): boolean {
  const now = monday(today()),
    open = weeks().filter((w) => w.monday < now && !store.cfg.weekTargets?.[w.monday]);
  if (!open.length) return false;
  store.cfg.weekTargets ??= {};
  for (const w of open) store.cfg.weekTargets[w.monday] = [w.target, w.excused];
  return true;
}

/* ---------- XP ---------- */
export interface PointsLine {
  label: string;
  xp: number;
}
export interface SessionPoints {
  id: string;
  lines: PointsLine[];
  total: number;
}
const loggedEntries = (s: Session): SetEntry[] => Object.values(s.log).flat().filter(Boolean) as SetEntry[];
const plural = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');

const ledger = $derived.by(() => {
  const byWeek = new Map(weeks().map((w) => [w.monday, w])),
    lastOfBlock = new Set(blocks().map(blockEnd)),
    doneIn = new Map<DateKey, number>(),
    out = new Map<string, SessionPoints>();
  doneList().forEach((s, index) => {
    const m = monday(s.date),
      week = byWeek.get(m),
      count = (doneIn.get(m) ?? 0) + 1;
    doneIn.set(m, count);
    const sets = loggedEntries(s);
    // sessions from before the app (no sets) only count toward their week
    if (!sets.length || !week) return;
    const skipped = sets.filter((x) => x.restSkipped).length,
      full = sets.length - skipped,
      lines: PointsLine[] = [];
    if (full) lines.push({label: plural(full, 'set'), xp: full * POINTS.set});
    if (skipped) lines.push({label: plural(skipped, 'set') + ', rest skipped', xp: skipped * POINTS.setRestSkipped});
    lines.push({label: 'Workout finished', xp: POINTS.finish});
    if (sets.length >= countSets(s)) lines.push({label: 'Every set logged', xp: POINTS.allSets});
    if (week.result === 'hit' && count === week.target) lines.push({label: 'Week target reached', xp: POINTS.week});
    if (lastOfBlock.has(index)) lines.push({label: 'Block finished', xp: POINTS.block});
    const base = lines.reduce((sum, x) => sum + x.xp, 0),
      bonus = Math.round(base * (week.multiplier - 1));
    if (bonus) lines.push({label: `Streak bonus ×${week.multiplier.toFixed(1)}`, xp: bonus});
    out.set(s.id, {id: s.id, lines, total: base + bonus});
  });
  return out;
});
/** what a finished session earned, line by line */
export const sessionPoints = (id: string): SessionPoints | undefined => ledger.get(id);

export interface Progress {
  xp: number;
  level: number;
  /** XP where this level starts and the next one does */
  from: number;
  to: number;
  streak: number;
  best: number;
  multiplier: number;
  week: Week;
  workouts: number;
}
const progress = $derived.by((): Progress => {
  let xp = 0;
  ledger.forEach((x) => (xp += x.total));
  const all = weeks(),
    level = levelOf(xp),
    // a week still open keeps the streak it started with; settled weeks set it
    streak = all.at(-1)?.streak ?? 0;
  return {
    xp,
    level,
    from: levelStart(level),
    to: levelStart(level + 1),
    streak,
    best: Math.max(0, ...all.map((w) => w.streak)),
    multiplier: multiplierFor(streak),
    week: all.at(-1) as Week,
    workouts: ledger.size,
  };
});
export const points = (): Progress => progress;

/* ---------- badges ---------- */
export interface Badge {
  id: string;
  name: string;
  /** how to earn it, where the name doesn't say */
  hint: string;
  earned: boolean;
}
const allBadges = $derived.by((): Badge[] => {
  const {workouts, best} = progress,
    real = doneList().filter((s) => loggedEntries(s).length),
    blockDone = blocks().some((b) => doneList().length > blockEnd(b));
  return [
    {id: 'first', name: 'First workout', hint: '', earned: workouts >= 1},
    {id: 'w10', name: '10 workouts', hint: '', earned: workouts >= 10},
    {id: 'w50', name: '50 workouts', hint: '', earned: workouts >= 50},
    {id: 'w100', name: '100 workouts', hint: '', earned: workouts >= 100},
    {id: 'block', name: 'Block done', hint: 'Finish a whole block', earned: blockDone},
    {id: 's4', name: '4-week streak', hint: 'On target 4 weeks running', earned: best >= 4},
    {id: 's12', name: '12-week streak', hint: 'On target 12 weeks running', earned: best >= 12},
    {id: 'visit', name: 'Guest gym', hint: 'Train at another gym', earned: real.some((s) => isVisit(s.gym))},
  ];
});
export const badges = (): Badge[] => allBadges;
