/* Starting and finishing a workout session. */
import {today} from '../lib/clock.svelte.ts';
import {weekdayAndDayOfMonth} from '../lib/dates.ts';
import {buzz, toast} from '../lib/feedback.svelte.ts';
import {curBlock, microNo, preview, templatesOf} from '../model/plan.svelte.ts';
import {badges, points, POINTS, sessionPoints} from '../model/points.svelte.ts';
import {canShare, shareName} from './friends.svelte.ts';
import {plan} from '../model/schedule.svelte.ts';
import {countSets, exAt, freezeVer, pagesOf, prevEntry, slotsOf, verdict} from '../model/select.svelte.ts';
import {gymFor, gymName, loggedSets, saveCfg, saveSess, store, totalLogged} from '../model/store.svelte.ts';
import type {PlannedSession, Session} from '../model/types.ts';
import CompleteSheet from '../ui/sheets/CompleteSheet.svelte';
import {goTo} from './navigation.ts';
import {openSheet} from './sheet.svelte.ts';
import {ui, type RestState} from './ui.svelte.ts';

/** Opens the logger for the next workout, creating today's session (and freezing its block) on first start. */
export function startSess(next: PlannedSession) {
  let s = Object.values(store.sess).find((x) => !x.done && x.started && x.tpl === next.tpl);
  if (!s) {
    if (!slotsOf(preview({...next, gym: gymFor(today())})).length)
      return toast('No exercises available. Check gym equipment.');
    const id = 's_' + today() + '_' + next.tpl,
      b = curBlock();
    if (store.sess[id]?.done) return toast('Already logged today');
    store.sess[id] = {
      id,
      tpl: next.tpl,
      date: today(),
      gym: gymFor(today()),
      log: {},
      started: Date.now(),
      blk: b.id,
      micro: microNo(),
    };
    s = store.sess[id];
    if (b.gen && !store.cfg.frozen?.[b.id]) {
      store.cfg.frozen = {...store.cfg.frozen, [b.id]: b.tpl};
      saveCfg();
    }
    if (freezeVer(b)) saveCfg();
    if (store.cfg.skip[today()]) {
      delete store.cfg.skip[today()];
      saveCfg();
    }
    saveSess(id);
  }
  const session = s;
  const first = pagesOf(session).findIndex((pg) => pg.some(({sl, i}) => loggedSets(session, i) < sl.sets));
  if (ui.session.id !== session.id) {
    endRest();
    ui.session = {id: session.id, page: first < 0 ? 0 : first, set: undefined};
    ui.draft = {};
  }
  goTo('sess');
}

/* ---------- rest between sets ---------- */
let restFinishTimer: ReturnType<typeof setTimeout> | undefined;
let restClearTimer: ReturnType<typeof setTimeout> | undefined;
let restSerial = 0;

/** Starts the rest after a logged set (seconds null: no rest, go straight to the superset partner). */
export function startRest({
  seconds,
  ...details
}: {seconds: number | null} & Omit<RestState, 'ends_at' | 'total_ms' | 'finished'>) {
  endRest();
  const total_ms = (seconds ?? 0) * 1000;
  ui.rest = {...details, ends_at: seconds ? Date.now() + total_ms : null, total_ms, finished: false};
  scheduleRestEnd();
}
/** The rest bar's Skip: ends the rest early and marks the set, which earns fewer points. */
export function skipRest() {
  ui.rest?.mark_rest_skipped();
  endRest();
  toast(`Rest skipped: that set earns ${POINTS.setRestSkipped} XP`);
}
export function endRest() {
  clearTimeout(restFinishTimer);
  clearTimeout(restClearTimer);
  restSerial++;
  ui.rest = null;
}
// at the deadline: buzz and say so wherever the user is, then fold the rest away
function scheduleRestEnd() {
  clearTimeout(restFinishTimer);
  const endsAt = ui.rest?.ends_at,
    serial = restSerial;
  if (!endsAt) return;
  restFinishTimer = setTimeout(
    () => {
      if (serial !== restSerial || !ui.rest) return;
      ui.rest.finished = true;
      buzz([40, 70, 40, 70, 90]);
      toast('Rest done');
      restClearTimer = setTimeout(() => serial === restSerial && endRest(), 6000);
    },
    Math.max(0, endsAt - Date.now()),
  );
}

/** The next planned workout's name and day ("Sat 19"), e.g. after skipping today or finishing. */
export function nextWorkout(): {name: string; day: string} | null {
  const next = plan(1)[0];
  if (!next) return null;
  const session = preview(next as PlannedSession);
  return {name: templatesOf(session)[session.tpl].name, day: weekdayAndDayOfMonth(session.date)};
}

/** Marks a session done and shows how its sets compare with last time. */
export function finish(s: Session) {
  endRest();
  let up = 0,
    same = 0,
    down = 0,
    volume = 0;
  Object.entries(s.log).forEach(([key, arr]) => {
    const i = +key.split(':')[1],
      station = exAt(s, i) + '@' + s.gym;
    arr.forEach((x, j) => {
      if (!x) return;
      volume += x.load * x.reps;
      const result = verdict(x, prevEntry(station, j, s.id));
      if (result === 'up') up++;
      else if (result === 'down') down++;
      else if (result) same++;
    });
  });
  const xpBefore = points().xp,
    earnedBefore = new Set(
      badges()
        .filter((b) => b.earned)
        .map((b) => b.id),
    );
  // the first finish while signed in offers sharing once
  const offerSharing = canShare() && !store.cfg.share;
  if (offerSharing) store.cfg.share = {name: shareName()};
  s.planned = countSets(s);
  s.done = true;
  s.finished = Date.now();
  saveSess(s.id);
  buzz([20, 50, 20, 50, 40]);
  goTo('today', false);
  openSheet(templatesOf(s)[s.tpl].name + ' complete', CompleteSheet, {
    sets: totalLogged(s),
    gym: gymName(s.gym),
    up,
    same,
    down,
    volume: Math.round(volume),
    minutes: s.started ? Math.max(1, Math.round((s.finished - s.started) / 60000)) : null,
    next: nextWorkout(),
    earned: sessionPoints(s.id) ?? null,
    xpBefore,
    streak: points().streak,
    newBadges: badges()
      .filter((b) => b.earned && !earnedBefore.has(b.id))
      .map((b) => b.name),
    offerSharing,
  });
  if (offerSharing) saveCfg();
}
