import {closeSheet, openSheet} from '../../app/sheet.svelte.ts';
import {ui} from '../../app/ui.svelte.ts';
import {today} from '../../lib/clock.svelte.ts';
import {toast} from '../../lib/feedback.svelte.ts';
import {gymName, saveCfg, saveSess, store, totalLogged} from '../../model/store.svelte.ts';
import type {Session} from '../../model/types.ts';
import ChooseGymSheet from './ChooseGymSheet.svelte';
import VisitGymSheet from './VisitGymSheet.svelte';

/** Today's location only: later sessions follow Usual week. Locked once a set is logged, so sets stay with the machine they were done on. */
export function chooseGym(current: string, live?: Session, then?: () => void) {
  if (live && totalLogged(live)) return toast('Location is locked after the first logged set');
  // the pick outlives the sheet (Other gym opens another), so it closes over plain values, not component props
  const pick = (g: string) => {
    if (live && live.gym !== g) {
      live.gym = g;
      delete live.ex;
      ui.draft = {};
      saveSess(live.id);
    }
    store.cfg.gym[today()] = g;
    saveCfg();
    closeSheet();
    toast(gymName(g) + ' today');
    then?.();
  };
  openSheet(then ? 'Start early?' : 'Training location', ChooseGymSheet, {
    current,
    early: !!then,
    pick,
    other: () => openSheet('Other gym', VisitGymSheet, {done: pick}),
  });
}
