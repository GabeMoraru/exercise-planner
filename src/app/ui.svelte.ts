/* UI state that is not saved: the open screen, the session cursor and unsaved set entries. */
import type {DateKey} from '../model/types.ts';

export type View = 'today' | 'week' | 'hist' | 'setup' | 'sess';
export const TABS = {today: 'Today', week: 'Schedule', hist: 'Exercises'} as const;
export type Tab = keyof typeof TABS;

/** the rest after a logged set, shown in place of the log controls; absolute times so it survives navigation */
export interface RestState {
  session_id: string;
  /** Date.now() when rest ends; null = no rest: go straight to the next exercise (superset A to B) */
  ends_at: number | null;
  total_ms: number;
  finished: boolean;
  /** shown instead of a countdown when there is no rest, e.g. "Go: Kelso shrug" or "All sets logged" */
  headline: string;
  /** true once nothing is left to log after this set (it was an update, or the last set): the bar shows a check */
  nothing_left_to_log: boolean;
  /** what was just logged, e.g. "100 × 6 · RIR 1-2" */
  receipt: string;
  /** takes the logged set back (the bar's Undo button) */
  undo_last_log: () => void;
  /** marks the logged set's rest as skipped (it earns fewer points) */
  mark_rest_skipped: () => void;
  /** set only when the set beat last time, e.g. "+5 lb vs last" */
  beat_last?: string;
  /** set when the set went a rep past failure: the receipt shows in red */
  past_failure?: boolean;
}

export const ui = $state({
  view: 'today' as View,
  /** waiting for the account's data: the first screen shows the animated logo */
  booting: true,
  /** the account's documents came from the server (or there is no account): safe to derive and save from them */
  serverData: false,
  /** the open session: which screen (page) and which set on it */
  session: {id: null as string | null, page: 0, set: undefined as number | undefined},
  /** typed but not yet logged values, by "<slot>_<set>" + L (load), R (reps) or I (RIR) */
  draft: {} as Record<string, string | number>,
  rest: null as RestState | null,
  /** first day of the month shown in Schedule */
  calendarMonth: '' as DateKey,
  library: {query: '', muscle: ''},
});
