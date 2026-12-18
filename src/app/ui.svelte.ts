/* UI state that is not saved: the open screen, the session cursor and unsaved set entries. */
import type {DateKey} from '../model/types.ts';

export type View = 'today' | 'week' | 'hist' | 'setup' | 'sess';
export const TABS = {today: 'Today', week: 'Schedule', hist: 'Exercises'} as const;
export type Tab = keyof typeof TABS;

export const ui = $state({
  view: 'today' as View,
  /** waiting for the account's data: the first screen shows "Loading" */
  booting: true,
  /** the open session: which screen (page) and which set on it */
  session: {id: null as string | null, page: 0, set: undefined as number | undefined},
  /** typed but not yet logged values, by "<slot>_<set>" + L (load), R (reps) or I (RIR) */
  draft: {} as Record<string, string | number>,
  /** first day of the month shown in Schedule */
  calendarMonth: '' as DateKey,
  library: {query: '', muscle: ''},
});
