/* Starting and finishing a workout session. */
import {today} from '../lib/clock.svelte.ts';
import {buzz, toast} from '../lib/feedback.svelte.ts';
import {curBlock, microNo, preview, templatesOf} from '../model/plan.svelte.ts';
import {exAt, freezeVer, pagesOf, prevEntry, slotsOf, verdict} from '../model/select.svelte.ts';
import {gymFor, gymName, loggedSets, saveCfg, saveSess, store, totalLogged} from '../model/store.svelte.ts';
import type {PlannedSession, Session} from '../model/types.ts';
import CompleteSheet from '../ui/sheets/CompleteSheet.svelte';
import {goTo} from './navigation.ts';
import {openSheet} from './sheet.svelte.ts';
import {ui} from './ui.svelte.ts';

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
    ui.session = {id: session.id, page: first < 0 ? 0 : first, set: undefined};
    ui.draft = {};
  }
  goTo('sess');
}

/** Marks a session done and shows how its sets compare with last time. */
export function finish(s: Session) {
  let up = 0,
    same = 0,
    down = 0;
  Object.entries(s.log).forEach(([key, arr]) => {
    const i = +key.split(':')[1],
      station = exAt(s, i) + '@' + s.gym;
    arr.forEach((x, j) => {
      if (!x) return;
      const result = verdict(x, prevEntry(station, j, s.id));
      if (result === 'up') up++;
      else if (result === 'down') down++;
      else if (result) same++;
    });
  });
  s.done = true;
  s.finished = Date.now();
  saveSess(s.id);
  buzz([20, 50, 20, 50, 40]);
  goTo('today');
  openSheet(templatesOf(s)[s.tpl].name + ' complete', CompleteSheet, {
    sets: totalLogged(s),
    gym: gymName(s.gym),
    up,
    same,
    down,
  });
}
