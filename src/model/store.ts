// @ts-nocheck
import {add, dow} from '../lib/dates.ts';
import {MYDAYS, MYGYMS, ORDER} from './data.ts';
import {clearStationIndex, toast} from './select.ts';
/* ---------- state + storage ---------- */
export const CFG0 = {skip: {}, on: {}, gym: {}, keep: {}, steps: {}, setup: {}, visits: {}, ver: {}};
export let st = {cfg: {...CFG0}, sess: {}},
  known = false,
  pending = true;
export let db = null,
  uid = null,
  col = null,
  view = 'today',
  sx = {id: null, i: 0},
  draft = {};
export function local() {
  try {
    const j = localStorage.getItem('wp1');
    if (j) {
      st = Object.assign(st, JSON.parse(j));
      st.cfg = norm(st.cfg);
      known = !!st.cfg.gyms;
    }
  } catch (e) {}
}
/* A saved setup without gyms predates editable gyms: it is Gabe's, so it keeps his gyms, days and the Meso 4 carry-over.
   An empty one is a new user's, cached before setup: it stays empty so they get the setup screen. */
const hasData = (c) =>
  !!(c.fri || c.days || ['on', 'skip', 'gym', 'keep', 'steps', 'setup'].some((k) => Object.keys(c[k] || {}).length));
export function norm(c) {
  c = {...CFG0, ...c};
  if (!c.gyms && hasData(c)) {
    c.gyms = JSON.parse(JSON.stringify(MYGYMS));
    c.days = MYDAYS.map(([g, s]) => ({g, s}));
    c.maxRow = 2;
    c.legacy = 1;
    for (const m in c.fri || {}) if (c.fri[m]) c.on[add(m, 4)] = 1;
  }
  (c.days || []).forEach((x) => {
    if (x.s === 'alt') x.s = 'rest';
    else if (x.s === 'ask') x.s = 'off';
  });
  // v2: 'cable' used to mean the dual tower; keep those gyms able to do flys
  if (c.gyms && !(c.eqv >= 2)) {
    c.gyms.forEach((g) => {
      if (g.eq.includes('cable') && !g.eq.includes('cable2')) g.eq.push('cable2');
    });
    c.eqv = 2;
  }
  // calendar 'rest' marks became 'no lift' dates
  c.skip = {...c.skip};
  for (const d in c.rec || {}) c.skip[d] = 1;
  delete c.rec;
  delete c.fri;
  return c;
}
export function saveLocal() {
  clearStationIndex();
  try {
    localStorage.setItem('wp1', JSON.stringify(st));
    return true;
  } catch (e) {
    return false;
  }
}
async function save(key) {
  const cached = saveLocal();
  if (!col) {
    if (!cached) toast('Storage unavailable. Keep this screen open.');
    return;
  }
  try {
    if (key === 'cfg') await db.doc(col + '/cfg').set(st.cfg);
    else await db.doc(col + '/' + key).set(st.sess[key]);
  } catch (e) {
    // when the server refuses writes (Firestore rules) every save fails: say it once per visit
    if (!cached) toast('Unable to save. Keep this screen open.');
    else if (!save.warned) {
      save.warned = 1;
      toast('Saving on this device only');
    }
  }
}
export const saveCfg = () => save('cfg'),
  saveSess = (id) => save(id);

/* ---------- scheduling ---------- */
export const gyms = () => st.cfg.gyms || [];
// a one-off visit to another gym is stored per date ('x_'+date) with its own equipment; its sets never feed your gyms' history
export const gymById = (id) => gyms().find((g) => g.id === id) || st.cfg.visits?.[id];
export const isVisit = (id) => !!st.cfg.visits?.[id];
export const gymFor = (d) => {
  const g = st.cfg.gym[d] || st.cfg.days?.[dow(d)]?.g;
  return gymById(g) ? g : gyms()[0]?.id;
};
export const dayMode = (d) => (st.cfg.days?.[dow(d)]?.s === 'pref' ? 'pref' : 'rest');
// sessions done before the app (no logs; they only set the queue and the rest-day rule)
const SEED = [
  {id: 'th1', tpl: 'UA', date: '2026-12-15', gym: 'work', done: true, log: {}, blk: 'm4', micro: 9},
  {id: 'th2', tpl: 'LA', date: '2026-12-16', gym: 'work', done: true, log: {}, blk: 'm4', micro: 9},
];
export const doneList = () =>
  [...(st.cfg.legacy ? SEED : []), ...Object.values(st.sess)]
    .filter((s) => s.done)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
export function nextTpl() {
  const d = doneList();
  if (!d.length) return 'UA';
  return ORDER[(ORDER.indexOf(d[d.length - 1].tpl) + 1) % 4];
}

// setters for state other modules change
export function setPending(value) {
  return (pending = value);
}
export function setDb(value) {
  return (db = value);
}
export function setUid(value) {
  return (uid = value);
}
export function setCol(value) {
  return (col = value);
}
export function setSx(value) {
  return (sx = value);
}
export function setDraft(value) {
  return (draft = value);
}
export function setView(value) {
  return (view = value);
}
