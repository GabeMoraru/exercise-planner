// @ts-nocheck
import {DAYS} from '../model/data.ts';
/* Dates as local "YYYY-MM-DD" strings */
export const pad = (n) => String(n).padStart(2, '0');
const ds = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pd = (s) => {
  const [a, b, c] = s.split('-').map(Number);
  return new Date(a, b - 1, c);
};
export const add = (s, n) => {
  const d = pd(s);
  d.setDate(d.getDate() + n);
  return ds(d);
};
export const today = () => ds(new Date());
export const dow = (s) => pd(s).getDay();
export const monday = (s) => add(s, -((dow(s) + 6) % 7));
export const nice = (s) => {
  const d = pd(s);
  return DAYS[d.getDay()] + ', ' + d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
};
