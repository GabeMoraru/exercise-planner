// @ts-nocheck
import './styles/app.css';
import './ui/motion.ts';
import {clearBlockCache} from './model/plan.ts';
import {toast} from './model/select.ts';
import {
  col,
  db,
  known,
  local,
  norm,
  pending,
  saveCfg,
  saveLocal,
  setCol,
  setDb,
  setPending,
  setUid,
  st,
  sx,
  uid,
  view,
} from './model/store.ts';
import {cloudConnect, onWeb} from './services/cloud.ts';
import {panel, render} from './ui/views.ts';
// on the web the device copy waits for sign-in: it belongs to one account
const web = onWeb();
if (!web) local();
setPending(!known);
render();
(async () => {
  try {
    const cloud = await cloudConnect();
    if (!cloud) throw 0;
    setDb(cloud.db);
    setUid(cloud.uid);
    setCol('data/users/' + uid);
    if (web) {
      setPending(!known);
      render();
    }
    const timer = setTimeout(() => {
      toast('Working from this device for now');
      ready();
    }, 10000);
    db.collection(col).onSnapshot(
      (q) => {
        clearTimeout(timer);
        if (q.metadata?.fromCache && !q.docs.length) return;
        let hasCfg = false;
        const was = canon([st.cfg, st.sess]),
          held = [st.cfg, {...st.sess}];
        q.docs.forEach((d) => {
          const v = d.data();
          if (d.id === 'widget') return;
          if (d.id === 'cfg') {
            hasCfg = true;
            st.cfg = norm(JSON.parse(JSON.stringify(v)));
          } else if (!(view === 'sess' && d.id === sx.id)) st.sess[d.id] = JSON.parse(JSON.stringify(v));
        });
        // a setup made on this device before the first sync
        if (!hasCfg && !q.metadata?.fromCache && st.cfg.gyms) saveCfg();
        // our own save comes back as a snapshot; redrawing then would cut off the tap's animation,
        // so keep the objects the open view's handlers already hold, or their next edit is lost
        const same = canon([st.cfg, st.sess]) === was;
        if (same) {
          st.cfg = held[0];
          Object.assign(st.sess, held[1]);
        }
        clearBlockCache();
        saveLocal();
        const first = pending;
        setPending(false);
        if (view !== 'sess' && !panel.open && (first || !same)) render();
      },
      () => {
        clearTimeout(timer);
        toast('Sync paused; saving on this device');
        ready();
      },
    );
  } catch (e) {
    if (web && !known) local();
    ready();
  }
})();
// JSON with sorted keys, so a synced copy compares equal to the local one
function canon(x) {
  return JSON.stringify(x, (k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}
function ready() {
  if (pending) {
    setPending(false);
    render();
  }
}
// dev server only (tests, console): window.T reads any module's live exports, e.g. T.st, T.plan(4)
if (import.meta.env.DEV)
  Promise.all(
    Object.values(import.meta.glob(['./**/*.ts', '!./main.ts', '!./services/firebase.ts'])).map((load) => load()),
  ).then((modules) => {
    window.T = new Proxy({}, {get: (_, name) => modules.find((m) => name in m)?.[name]});
  });
