/* Today's date as reactive state, so cached plans roll over at midnight and when the app comes back to the foreground. */
import {dateKey} from './dates.ts';
import type {DateKey} from '../model/types.ts';

const clock = $state({date: dateKey(new Date())});
const tick = () => {
  const date = dateKey(new Date());
  if (date !== clock.date) clock.date = date;
};
setInterval(tick, 30_000);
document.addEventListener('visibilitychange', tick);
/** today as "YYYY-MM-DD" */
export const today = (): DateKey => clock.date;
