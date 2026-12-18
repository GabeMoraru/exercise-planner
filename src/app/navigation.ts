import {buzz, hideToast} from '../lib/feedback.svelte.ts';
import {saveCfg, store} from '../model/store.svelte.ts';
import {ui, type View} from './ui.svelte.ts';

/** Opens a screen. Onboarding (gym setup, then the schedule) ends at the first other screen. */
export function goTo(view: View) {
  if (ui.view !== view) hideToast();
  if (store.cfg.onboarding && view !== 'setup' && view !== 'week') {
    delete store.cfg.onboarding;
    saveCfg();
  }
  ui.view = view;
  scrollTo(0, 0);
  buzz(6);
}
