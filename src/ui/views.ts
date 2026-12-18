// @ts-nocheck
import {add, dow, nice, pad, pd, today} from '../lib/dates.ts';
import {$, esc} from '../lib/dom.ts';
import {DAYS, EQ, EQALL, EX, MUSC, TPL, rirLabel} from '../model/data.ts';
import {TT, blkOf, blockAt, clearBlockCache, curBlock, microNo, microOf, slotAt} from '../model/plan.ts';
import {plan, toggleDay} from '../model/schedule.ts';
import {buzz, clearVersionCache, exAt, exHistory, fmtL, pagesOf, prescribe, slotsOf, toast} from '../model/select.ts';
import {
  CFG0,
  col,
  dayMode,
  db,
  doneList,
  gymById,
  gymFor,
  gyms,
  isVisit,
  pending,
  saveCfg,
  saveSess,
  setDraft,
  setView,
  st,
  view,
} from '../model/store.ts';
import {authNeeded, firebaseBackend, webAuth} from '../services/cloud.ts';
import {demoPlayer, demoSheet, demoStart, exCues, formView, muscle} from './demo/form.ts';
import {contours, icon, motion, reduce, revealRows, weight} from './icons.ts';
import {histBox, setupRow, setupSheet, vLibrary} from './library.ts';
import {pageRest, renderSess, setName, startSess, timeline, timelineHTML} from './session.ts';
export const tabs = {today: 'Today', week: 'Schedule', hist: 'Exercises'};
export const v = $('v'),
  panel = $('panel');
export const logged = (s, i) => (s.log[s.tpl + ':' + i] || []).filter(Boolean).length;
export const totalLogged = (s) => Object.values(s.log).flat().filter(Boolean).length;
export const countSets = (s) => slotsOf(s).reduce((sum, x) => sum + x.sl.sets, 0);
// a started session is live if it is today's or has sets logged; one opened on an earlier day and never logged is ignored
const logged0 = (s) => Object.values(s.log || {}).some((x) => Array.isArray(x) && x.some(Boolean));
export const liveSession = () =>
  Object.values(st.sess).find((s) => !s.done && s.started && (s.date === today() || (s.date < today() && logged0(s))));
export const gymName = (g) => esc(gymById(g)?.name || 'Removed gym');
export const gymIcon = (g) => gymById(g)?.ic || 'pin';
export const shortDate = (d) => pd(d).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
export const timeLabel = (sec) => Math.floor(sec / 60) + ':' + pad(sec % 60);
const heading = (title, extra = '') => `<div class="heading"><h2>${title}</h2>${extra}</div>`;
export function goTo(name) {
  const old = view,
    previous = $('tabs').querySelector('[aria-current=true]');
  if (old !== name) $('toast').classList.remove('on');
  // onboarding (gym setup, then the schedule) ends at the first other screen
  if (st.cfg.onboarding && name !== 'setup' && name !== 'week') {
    delete st.cfg.onboarding;
    saveCfg();
  }
  setView(name);
  render();
  v.scrollTop = 0;
  scrollTo(0, 0);
  buzz(6);
  if (old === view) return;
  v.focus({preventScroll: true});
  const current = $('tabs').querySelector('[aria-current=true]');
  if (previous && current && old !== 'sess' && view !== 'sess') {
    const dx = previous.offsetLeft - current.offsetLeft;
    motion(current.querySelector('.tabFill'), [{transform: `translateX(${dx}px)`}, {transform: 'none'}], 360);
  }
  const direction = Math.sign(Object.keys(tabs).indexOf(view) - Object.keys(tabs).indexOf(old));
  motion(v, [
    {opacity: 0.5, transform: 'translateY(9px)', clipPath: direction > 0 ? 'inset(0 5% 0 0)' : 'inset(0 0 0 5%)'},
    {opacity: 1, transform: 'none', clipPath: 'inset(0)'},
  ]);
  if (view === 'today' && v.querySelector('.plan')) revealRows(v.querySelector('.plan .surface'));
  if (view === 'setup') revealRows(v.querySelector('.surface'));
}
$('tabs').innerHTML = Object.entries(tabs)
  .map(([k, name]) => `<button data-view="${k}"><i class="tabFill"></i>${icon(k, 22)}${name}</button>`)
  .join('');
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => goTo(b.dataset.view)));
export function render() {
  const session = view === 'sess',
    screen = authNeeded ? 'signin' : !st.cfg.gyms ? 'welcome' : view;
  const bar = $('header'),
    tabs = $('tabs'),
    shown = !bar.hidden && !tabs.hidden;
  bar.hidden = session || !st.cfg.gyms || authNeeded;
  tabs.hidden = !!st.cfg.onboarding;
  // the bottom tab bar docks in when leaving a session or finishing onboarding
  if (!shown && !bar.hidden && !tabs.hidden && getComputedStyle(tabs).position === 'fixed')
    motion(tabs, [{transform: 'translateY(100%)'}, {transform: 'none'}], 340);
  // entrance animations (charts, meters, the dumbbell) play when a screen opens, not on every redraw
  const entering = v.dataset.shown !== screen;
  if (entering) {
    v.dataset.shown = screen;
    clearTimeout(render.t);
    render.t = setTimeout(() => v.classList.remove('enter'), 1200);
  }
  const keep = entering || v.classList.contains('enter');
  if (authNeeded) vSignIn();
  else if (!st.cfg.gyms) vWelcome();
  else if (session) renderSess();
  else {
    document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.view === view));
    v.className = view + (keep ? ' enter' : '');
    ({today: vToday, week: vWeek, hist: vLibrary, gear: vLibrary, setup: vSetup})[view]();
  }
  v.classList.toggle('enter', keep);
}
export function preview(x, n = 0) {
  const d = doneList().length + n,
    b = blockAt(d);
  return {id: 'preview', ...x, log: {}, blk: b.id, micro: microOf(b, d)};
}
// Short labels for scanning. Keep exact equipment and technique in the logger.
export const names = {
  rowH: 'Chest-supported T-bar row',
  rowW: 'Chest-supported row',
  kelsoW: 'Kelso shrug',
  latC: 'Single-arm cable lateral raise',
  pushdown: 'Single-arm cable pushdown',
  ohext: 'Cable overhead extension',
  dbcurl: 'Alternating DB curl',
  preacher: 'Machine preacher curl',
  pulldown: 'Wide-grip lat pulldown',
  revcurl: 'EZ-bar reverse curl',
  pecfly: 'Pec fly machine',
  toepress: 'Single-leg toe press',
  curlS: 'Seated leg curl',
  neck: 'Lying neck curl',
};
// hyphenated words never split across lines ("T-bar" stays whole)
export const shortName = (ex, plain) => {
  const n = esc(names[ex] || EX[ex].n);
  return plain ? n : n.replace(/\S+-\S+/g, '<span class="nw">$&</span>');
};
function exerciseRows(s) {
  const load = ({sl, i}) => {
    const p = prescribe(s, i, Math.min(logged(s, i), sl.sets - 1));
    return logged(s, i) >= sl.sets ? icon('check') : p.load == null ? 'Set load' : fmtL(p.load) + ' <small>lb</small>';
  };
  const sets = (sl) => `${sl.sets} set${sl.sets === 1 ? '' : 's'}`;
  const row = (x) =>
    `<button class="row" data-ex="${x.i}">${formView.thumbnail(x.ex)}<span class="name">${shortName(x.ex)}<small>${sets(x.sl)} <span>·</span> ${x.sl.range.join('–')} reps</small></span><b class="load">${load(x)}</b>${icon('right', 17)}</button>`;
  // a superset is one card: both exercises, done back to back, one tap
  const pair = (pg) => {
    const [a, b] = pg,
      same = a.sl.range.join() === b.sl.range.join();
    return `<button class="row ssCard" data-ex="${a.i}" aria-label="Superset: ${shortName(a.ex, 1)}, then ${shortName(b.ex, 1)}"><span class="ssThumbs">${pg.map((x) => formView.thumbnail(x.ex)).join('')}<i>${icon('link', 12)}</i></span>
  <span class="ssBody">${pg.map((x, n) => `<span class="ssName">${n ? '<i>+</i>' : ''}${shortName(x.ex)}</span><b class="load">${load(x)}</b>`).join('')}
  <small><em>Superset</em><span class="nw">${a.sl.sets === b.sl.sets ? sets(a.sl) : a.sl.sets + ' + ' + b.sl.sets + ' sets'}${same ? ' · ' + a.sl.range.join('–') + ' reps' : ''}</span></small></span>${icon('right', 17)}</button>`;
  };
  return pagesOf(s)
    .map((pg) => (pg.length > 1 ? pair(pg) : row(pg[0])))
    .join('');
}
// A summary doc for a future home-screen widget: the schedule as the app plans it, and the next session's first-set targets.
let lastWidget = '';
function syncWidget(s) {
  if (!col) return;
  const ex = pagesOf(s).flatMap((pg) =>
    pg.map(({sl, i, ex: k}, n) => {
      const p = prescribe(s, i, 0);
      return {
        n: names[k] || EX[k].n,
        sets: sl.sets,
        reps: sl.range.join('–'),
        load: p.load,
        rir: rirLabel(p.rir),
        ...(pg.length > 1 ? {ss: 'AB'[n]} : {}),
      };
    }),
  );
  const b = curBlock(),
    t = today(),
    dw = timeline().find((x) => x.dead && x.dead[1] >= t)?.dead,
    live = liveSession();
  const d = {
      tpl: s.tpl,
      date: s.date,
      gym: s.gym,
      ex,
      plan: plan(8).map((x) => x.date + ':' + x.tpl + ':' + x.gym),
      live: live ? 1 : 0,
      done: doneList()
        .slice(-8)
        .map((x) => x.date + ':' + x.tpl),
      dead: dw ? dw[0] + ':' + dw[1] : '',
      meso: +b.name.replace(/\D/g, ''),
      micro: microNo(),
      len: b.len,
      focus: b.gen ? b.f1.map((g) => MUSC[g]) : [],
    },
    j = JSON.stringify(d);
  if (j === lastWidget) return;
  lastWidget = j;
  db.doc(col + '/widget')
    .set({...d, at: new Date().toISOString()})
    .catch(() => {
      lastWidget = '';
    });
}
// the A/B switch of a superset card: each exercise with its muscles, the pick sliding between them
// how a superset runs, drawn as a flow: A, straight into B, then the rest
export const ssFlow = (pg) =>
  `<div class="ssFlow" role="img" aria-label="A then B with no rest, then ${timeLabel(pageRest(pg))} rest"><em>${icon('link', 13)}Superset</em><b>A</b><i><span>No rest</span></i><b>B</b><i></i><strong>${icon('clock', 14)}${timeLabel(pageRest(pg))}<small>rest</small></strong></div>`;
export const ssPicker = (pg, on, meta, side = '') =>
  `<div class="ssPick" role="group" aria-label="Superset exercises">${pg
    .map((x, n) => {
      const e = EX[x.ex];
      return `${n ? '<span class="ssGap" aria-hidden="true"></span>' : ''}<button class="ssEx" data-pick="${n}" aria-pressed="${n === on}"><span class="ssMus">${muscle(e.g, e.delt)}<b>${'AB'[n]}</b></span><span class="ssTxt">${esc(e.n)}<small>${meta(x)}</small></span>${side && side(x)}</button>`;
    })
    .join('')}</div>`;
function slotDetail(s, i) {
  const sl = slotAt(s, i),
    ex = exAt(s, i),
    key = ex + '@' + s.gym;
  return `${Array.from({length: sl.sets}, (_, k) => {
    const entry = s.log[s.tpl + ':' + i]?.[k],
      p = entry || prescribe(s, i, k);
    return `<div class="target"><strong>${setName(sl, k)}${entry ? ' ✓' : ''}</strong><b>${p.load == null ? 'Choose load' : fmtL(p.load) + ' lb'} × ${p.reps} · ${rirLabel(p.rir)} RIR</b></div>`;
  }).join('')}
  ${histBox(exHistory(key).slice().reverse())}${setupRow(key)}${demoPlayer(ex)}${exCues(ex)}`;
}
function bindRows(el, s) {
  formView.previews(el);
  el.querySelectorAll('[data-ex]').forEach(
    (btn) =>
      (btn.onclick = function show(_, on = 0, how) {
        const i = +btn.dataset.ex,
          pg = pagesOf(s).find((q) => q.some((x) => x.i === i));
        const bind = (j) => {
          demoStart();
          $('exSetup').onclick = () =>
            setupSheet(exAt(s, j) + '@' + s.gym, () =>
              show(
                0,
                pg.findIndex((x) => x.i === j),
                'back',
              ),
            );
        };
        if (!pg || pg.length < 2) {
          const e = EX[exAt(s, i)];
          sheet(
            e.n,
            `<p class="note">${e.m} · ${gymName(s.gym)} · ${timeLabel(slotAt(s, i).rest)} rest</p>${slotDetail(s, i)}`,
            how,
          );
          return bind(i);
        }
        // a superset opens as one sheet; A and B switch in place
        sheet(
          'Superset',
          `<p class="note ssGym">${icon('pin', 15)}${gymName(s.gym)}</p>${ssFlow(pg)}
  ${ssPicker(pg, on, (x) => `${x.sl.sets} set${x.sl.sets === 1 ? '' : 's'} · ${x.sl.range.join('–')} reps`)}<div id="ssDetail">${slotDetail(s, pg[on].i)}</div>`,
          how,
        );
        bind(pg[on].i);
        panel.querySelectorAll('[data-pick]').forEach(
          (b) =>
            (b.onclick = () => {
              const n = +b.dataset.pick;
              if (b.getAttribute('aria-pressed') === 'true') return;
              panel.querySelectorAll('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', x === b));
              buzz(6);
              $('ssDetail').innerHTML = slotDetail(s, pg[n].i);
              bind(pg[n].i);
              motion(
                $('ssDetail'),
                [
                  {opacity: 0, transform: `translateX(${n ? 22 : -22}px)`},
                  {opacity: 1, transform: 'none'},
                ],
                300,
              );
            }),
        );
      }),
  );
}
function vToday() {
  const live = liveSession(),
    p = plan(4),
    nx = live || p[0];
  const title = `<div class="heading"><h1>Today</h1><button class="text" id="date">${icon('week', 17)}${nice(today())}</button></div>`;
  if (!nx) {
    v.innerHTML = `<div>${title}<p class="empty">No days available this week.</p><button class="primary" id="openWeek">Edit schedule</button></div>`;
    $('date').onclick = $('openWeek').onclick = () => goTo('week');
    return;
  }
  const s = live || preview(nx),
    now = s.date === today(),
    all = countSets(s),
    upcoming = p.slice(1);
  const early = !live && !now;
  v.innerHTML = `<div class="overview">${title}
 <section class="hero">
  ${contours()}
  <button class="model" aria-label="Rotate dumbbell"><canvas width="912" height="768"></canvas></button>
  <div class="copy">
   <div class="kicker" id="heroKicker"><i></i>${live ? 'In progress' : now ? 'Today’s workout' : 'Next · ' + nice(s.date)}</div>
   <h2 id="heroName">${TT(s)[s.tpl].name}</h2>
   ${live || now ? `<button class="place" id="place">${icon('pin', 17)}${gymName(s.gym)}${icon(live && totalLogged(s) ? 'lock' : 'down', 15)}</button>` : `<span class="place">${icon('pin', 17)}${gymName(s.gym)}</span>`}
   <div class="counts" id="heroCounts">${slotsOf(s).length} exercises <i></i> ${live ? totalLogged(s) + '/' : ''}${all} sets</div>
  </div>
  <button class="start" id="start">${icon('play', 18)}${live ? 'Resume session' : early ? 'Start early' : 'Start session'}</button>
 </section>
 ${now && !live ? '<button class="text skipDay" id="skipT">Can’t train today?</button>' : ''}
 <section class="up">${heading('Up next', '<button class="text" id="openWeek">Schedule ' + icon('arrow', 16) + '</button>')}
 <div class="surface">${upcoming.map((x, i) => `<button class="row" data-next="${i}" id="up${x.date}"><span class="datebox">${DAYS[dow(x.date)]}<b>${pd(x.date).getDate()}</b></span><span class="name">${TPL[x.tpl].name}<small>${gymName(x.gym)}</small></span><span class="tag ${x.tpl[0]}">${countSets(preview(x, i + 1))} sets</span>${icon('right', 17)}</button>`).join('') || '<p class="empty">No later sessions planned</p>'}</div></section></div>
 <section class="plan">${heading('Session plan', `<small class="weekMeter">Week ${s.micro} of ${blkOf(s).len}<span aria-hidden="true">${Array.from({length: blkOf(s).len}, (_, i) => `<i style="--i:${i}" class="${i + 1 < s.micro ? 'elapsed' : i + 1 === s.micro ? 'active' : ''}"></i>`).join('')}</span></small>`)}
 <div class="surface">${exerciseRows(s) || '<p class="empty">No exercises match this gym’s equipment.<br><button class="text" id="fixGym">Edit equipment</button></p>'}</div></section>`;
  weight(v.querySelector('canvas'));
  bindRows(v, s);
  syncWidget(s);
  $('date').onclick = $('openWeek').onclick = () => goTo('week');
  if ($('place')) $('place').onclick = () => chooseGym(s, live);
  $('start').onclick = () => (early ? chooseGym({gym: gymFor(today())}, null, () => startSess(nx)) : startSess(nx));
  if ($('fixGym')) {
    $('fixGym').onclick = () => (isVisit(s.gym) ? chooseGym(s, live) : gymSheet(s.gym));
    if (!early) {
      $('start').innerHTML = 'Change gym ' + icon('arrow');
      $('start').onclick = () => chooseGym(s, live);
    }
  }
  if ($('skipT'))
    $('skipT').onclick = () => {
      st.cfg.skip[today()] = 1;
      saveCfg();
      render();
      toast('Moved to the next available day');
    };
  v.querySelectorAll('[data-next]').forEach(
    (b) =>
      (b.onclick = () => {
        const n = +b.dataset.next,
          x = preview(upcoming[n], n + 1);
        sheet(
          TT(x)[x.tpl].name,
          `<p class="note">${nice(x.date)} · ${gymName(x.gym)} · ${countSets(x)} sets</p>${exerciseRows(x)}`,
        );
        bindRows(panel, x);
      }),
  );
}
/* Today's location only: later sessions follow Usual week. Locked once a set is logged, so sets stay with the machine they were done on. */
function chooseGym(s, live, then) {
  if (live && totalLogged(s)) return toast('Location is locked after the first logged set');
  sheet(
    then ? 'Start early?' : 'Training location',
    `<p class="note">${then ? 'Where are you training today?' : 'Today only'}</p>
 ${gyms()
   .map(
     ({id: g}) =>
       `<button class="row" data-gym="${g}">${icon(gymIcon(g))}<span class="name">${gymName(g)}</span>${s.gym === g ? icon('check') : ''}</button>`,
   )
   .join('')}
 <button class="row" data-gym="">${icon('pin')}<span class="name">Other gym<small>One-off. Its sets stay separate.</small></span>${isVisit(s.gym) ? icon('check') : ''}</button>`,
  );
  const pick = (g) => {
    if (live && s.gym !== g) {
      s.gym = g;
      delete s.ex;
      setDraft({});
      saveSess(s.id);
    }
    st.cfg.gym[today()] = g;
    saveCfg();
    closeSheet();
    render();
    toast(gymName(g) + ' today');
    then?.();
  };
  panel
    .querySelectorAll('[data-gym]')
    .forEach((b) => (b.onclick = () => (b.dataset.gym ? pick(b.dataset.gym) : visitSheet(pick))));
}
const eqChecks = (eq) =>
  EQ.map(
    ([h, o]) =>
      `<h3 class="cueHead">${h}</h3><div class="checks">${Object.entries(o)
        .map(
          ([k, l]) =>
            `<label><input type="checkbox" name="eq" value="${k}" ${eq.includes(k) ? 'checked' : ''}>${l}</label>`,
        )
        .join('')}</div>`,
  ).join('');
function visitSheet(done) {
  const id = 'x_' + today(),
    old = st.cfg.visits[id],
    src = gymById(gymFor(today())) || gyms()[0],
    g = old || {eq: [...src.eq], db: src.db};
  sheet(
    'Other gym',
    `<form id="visitForm"><p class="note">Untick what it lacks. Missing equipment swaps to an equivalent.</p>
 ${
   gyms().length
     ? `<div class="pair">${gyms()
         .map((x) => `<button type="button" data-copy="${x.id}">Copy ${esc(x.name)}</button>`)
         .join('')}</div>`
     : ''
 }
 <label>Heaviest dumbbell (lb)<input name="db" type="number" min="5" step="5" inputmode="numeric" value="${g.db}"></label>
 ${eqChecks(g.eq)}<button class="primary">Use for today</button></form>`,
  );
  panel.querySelectorAll('[data-copy]').forEach(
    (b) =>
      (b.onclick = () => {
        const G = gymById(b.dataset.copy);
        panel.querySelectorAll('[name=eq]').forEach((c) => (c.checked = G.eq.includes(c.value)));
        panel.querySelector('[name=db]').value = G.db;
        selectOne(b);
      }),
  );
  $('visitForm').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    st.cfg.visits = {
      ...st.cfg.visits,
      [id]: {id, name: 'Other gym', ic: 'pin', db: Number(f.get('db')) || 50, eq: f.getAll('eq')},
    };
    clearVersionCache();
    done(id);
  };
}
export function selectOne(b) {
  for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
  buzz(6);
}
// how: 'back' slides the next sheet in from the left, 'swap' redraws in place (motion.js animates the difference)
export function sheet(title, html, how) {
  const open = panel.open,
    top = panel.scrollTop;
  panel.innerHTML = `<div class="sheetBody"><div class="sheetHead"><h2 id="sheetTitle">${esc(title)}</h2><button id="shClose" class="round" aria-label="Close">${icon('close')}</button></div>${html}</div>`;
  if (!open) {
    panel.style.transform = '';
    panel.showModal();
  } else if (how !== 'swap')
    motion(panel.firstChild, [
      {opacity: 0.5, transform: `translateX(${how === 'back' ? -18 : 18}px)`},
      {opacity: 1, transform: 'none'},
    ]);
  panel.scrollTop = how === 'swap' ? top : 0;
  $('shClose').onclick = closeSheet;
  const head = panel.querySelector('.sheetHead');
  let startY;
  head.onpointerdown = (e) => {
    if (e.pointerType !== 'touch' || e.target.closest('button')) return;
    startY = e.clientY;
    head.setPointerCapture(e.pointerId);
  };
  head.onpointermove = (e) => {
    if (startY == null || reduce.matches) return;
    panel.style.transform = 'translateY(' + Math.max(0, e.clientY - startY) + 'px)';
  };
  head.onpointerup = head.onpointercancel = (e) => {
    if (startY == null) return;
    const dy = e.clientY - startY;
    startY = null;
    if (dy > 74 && e.type === 'pointerup') return closeSheet(true);
    panel.style.transform = '';
    if (dy > 0) motion(panel, [{transform: 'translateY(' + dy + 'px)'}, {transform: 'none'}]);
  };
  panel.onclick = (e) => {
    if (e.target === panel) closeSheet();
  };
}
// a dragged sheet closes from where it was let go
export function closeSheet(dragged) {
  if (!dragged) panel.style.transform = '';
  panel.close();
  if (dragged)
    setTimeout(() => {
      if (!panel.open) panel.style.transform = '';
    }, 250);
}

/* Schedule */
let calM = null; // first day of the month shown in Schedule
function calHTML(p, dead) {
  const t = today(),
    m = calM,
    first = pd(m),
    y = first.getFullYear(),
    mo = first.getMonth(),
    n = new Date(y, mo + 1, 0).getDate(),
    live = liveSession();
  const lead = (first.getDay() + 6) % 7,
    cells = [];
  for (let i = 0; i < lead; i++) cells.push('<i></i>');
  for (let k = 0; k < n; k++) {
    const d = add(m, k),
      done = doneList().find((x) => x.date === d),
      active = live?.date === d,
      it = done || (active ? live : p.find((x) => x.date === d));
    const st2 = it
      ? done
        ? 'done'
        : 'lift'
      : st.cfg.skip[d]
        ? 'off'
        : dead(d)
          ? 'dead'
          : dayMode(d) === 'pref' || st.cfg.on[d]
            ? 'free'
            : 'rest';
    const fixed = d < t || done || active;
    cells.push(
      `<button class="cd ${st2}${d === t ? ' now' : ''}" ${fixed ? 'disabled' : ''} data-day="${d}" data-w="${it ? 1 : ''}" aria-label="${nice(d)}${it ? ', ' + TPL[it.tpl].name + ', ' + gymName(it.gym) : ', ' + {rest: 'Rest', off: 'No lift', dead: 'Dead week', free: 'Rest'}[st2]}"><b>${k + 1}</b><small>${it ? it.tpl + icon(gymIcon(it.gym), 10) : d < t ? '' : st2 === 'off' || st2 === 'free' || st2 === 'rest' ? 'Rest' : ''}</small></button>`,
    );
  }
  const label = first.toLocaleDateString('en-US', {month: 'long', year: 'numeric'}),
    m1 = t.slice(0, 8) + '01';
  return `<section class="cal">${heading(`<span id="calTitle">${label}</span>`, `<span class="calNav"><button class="round" id="calPrev" ${m <= m1 ? 'disabled' : ''} aria-label="Previous month">${icon('left', 18)}</button><button class="round" id="calNext" aria-label="Next month">${icon('right', 18)}</button></span>`)}
 <div class="surface"><div class="calHead">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div><div class="calGrid">${cells.join('')}</div>
 <p class="legend">${[
   ['lift', 'Workout'],
   ['free', 'Rest'],
   ['off', 'No lift'],
   ['dead', 'Dead week'],
 ]
   .map(([k, l]) => `<span><span class="k ${k}"></span>${l}</span>`)
   .join('')}</p></div></section>`;
}
function vWeek() {
  const t = today();
  if (!calM || calM < t.slice(0, 8) + '01') calM = t.slice(0, 8) + '01';
  const p = plan(70),
    tl = timeline(),
    dead = (d) => tl.some((x) => x.dead && d >= x.dead[0] && d <= x.dead[1]);
  v.innerHTML = `<div class="heading"><h1>Schedule</h1><button class="text" id="gd">${icon('gear', 16)}Gyms</button></div>
 <div class="calendarLayout">${calHTML(p, dead)}
 ${daysHTML()}</div>
 <button class="primary" id="viewPlan">View workout ${icon('arrow')}</button>
 <section>${heading('Training plan')}${timelineHTML(tl)}</section>`;
  daysWire(v);
  $('viewPlan').onclick = () => goTo('today');
  $('gd').onclick = () => goTo('setup');
  const shift = (k) => {
    const f = pd(calM);
    const g = new Date(f.getFullYear(), f.getMonth() + k, 1);
    calM = g.getFullYear() + '-' + String(g.getMonth() + 1).padStart(2, '0') + '-01';
    vWeek();
    motion(
      v.querySelector('.calGrid'),
      [
        {transform: `translateX(${k * 28}px)`, opacity: 0.4},
        {transform: 'none', opacity: 1},
      ],
      320,
    );
    $(k > 0 || $('calPrev').disabled ? 'calNext' : 'calPrev').focus({preventScroll: true});
  };
  $('calPrev').onclick = () => shift(-1);
  $('calNext').onclick = () => shift(1);
  v.querySelectorAll('.cd[data-day]').forEach(
    (b) =>
      (b.onclick = () => {
        const d = b.dataset.day;
        toggleDay(d, b.dataset.w ? 'workout' : b.classList.contains('off') ? 'off' : 'rest');
        const before = new Map([...v.querySelectorAll('.cd')].map((x) => [x.dataset.day, x.className + x.textContent]));
        saveCfg();
        buzz(8);
        vWeek();
        v.querySelectorAll('.cd').forEach((x) => {
          if (before.get(x.dataset.day) !== x.className + x.textContent)
            motion(
              x,
              [
                {transform: 'scale(.82)', opacity: 0.4},
                {transform: 'none', opacity: 1},
              ],
              x.dataset.day === d ? 320 : 520,
            );
        });
        v.querySelector(`[data-day="${d}"]`)?.focus({preventScroll: true});
      }),
  );
}
/* Gyms & days: up to 3 gyms, each with its equipment; a gym and a mode per weekday; time off. */
const MODES = [
  ['pref', 'Lift'],
  ['rest', 'No lift'],
];
const WEEK = [1, 2, 3, 4, 5, 6, 0];
function vWelcome() {
  v.className = 'welcome';
  v.innerHTML = pending
    ? '<p role="status">Loading your plan…</p>'
    : `<div class="welcomeBody">
 <div class="welcomeMark">${document.querySelector('.brand').innerHTML}</div>
 <div class="intro"><h1>Plan your <em>next lift.</em></h1>
 <p>Build an upper/lower split around your equipment and training days. Track each set as you go.</p></div>
 <section class="showcase" aria-label="Exercise previews">
 <button id="sample"></button>
 <button id="freeze" aria-label="Pause preview">${icon('pause', 18)}</button>
 <div class="sampleTools"><button id="samplePrev" aria-label="Previous preview">${icon('left')}</button>
 <div aria-live="polite" id="sampleName"></div>
 <button id="sampleNext" aria-label="Next preview">${icon('right')}</button></div>
 </section>
 <button class="primary" id="go">Set up my gym ${icon('arrow', 22)}</button></div>`;
  if (pending) return;
  const demos = [
    ['latM', 'Lateral raise'],
    ['hack', 'Hack squat'],
    ['dbcurl', 'Dumbbell curl'],
  ];
  let slide = 0;
  function show(dir) {
    slide = (slide + dir + demos.length) % demos.length;
    const [key, label] = demos[slide],
      sample = $('sample');
    sample.innerHTML = `<canvas width="720" height="540" data-rep="${key}" data-live aria-hidden="true"></canvas>
   ${contours()}<span>${icon('play', 12)} View form</span>`;
    sample.setAttribute('aria-label', 'View ' + label + ' form');
    $('sampleName').innerHTML =
      label + '<small>' + demos.map((_, i) => `<i class="${i === slide ? 'selected' : ''}"></i>`).join('') + '</small>';
    sample.onclick = () => {
      if (!swiped) demoSheet(key);
    };
    formView.previews(sample);
    motion(
      $('sampleName'),
      [
        {opacity: 0.4, transform: `translateX(${dir * 12}px)`},
        {opacity: 1, transform: 'none'},
      ],
      285,
    );
    motion(
      sample.firstChild,
      [
        {opacity: 0.2, transform: `translateX(${dir * 45}px) scale(.93)`},
        {opacity: 1, transform: 'none'},
      ],
      460,
    );
  }
  let touch,
    swiped = false;
  const stage = $('sample');
  stage.onpointerdown = (e) => {
    swiped = false;
    touch = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null;
  };
  stage.onpointerup = (e) => {
    if (!touch) return;
    const dx = e.clientX - touch[0],
      dy = e.clientY - touch[1];
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) {
      swiped = true;
      show(dx < 0 ? 1 : -1);
    }
    touch = null;
  };
  stage.onkeydown = () => {
    swiped = false;
  };
  $('freeze').onclick = () => {
    const paused = $('sample').toggleAttribute('data-paused');
    $('freeze').innerHTML = icon(paused ? 'play' : 'pause', 18);
    $('freeze').setAttribute('aria-label', paused ? 'Play preview' : 'Pause preview');
  };
  show(0);
  $('samplePrev').onclick = () => show(-1);
  $('sampleNext').onclick = () => show(1);
  $('go').onclick = () => {
    st.cfg = {
      ...CFG0,
      gyms: [{id: 'g' + Date.now().toString(36), name: 'My gym', ic: 'home', db: 100, eq: [...EQALL]}],
      days: [0, 1, 2, 3, 4, 5, 6].map((d) => ({g: null, s: [1, 2, 4, 6].includes(d) ? 'pref' : 'rest'})),
      maxRow: 2,
      onboarding: 1,
    };
    saveCfg();
    goTo('setup');
  };
}
// web app only: Firebase accounts (cloud.js)
function vSignIn() {
  v.className = 'welcome signin';
  v.innerHTML = `<div class="welcomeBody">
 <div class="welcomeMark">${document.querySelector('.brand').innerHTML}</div>
 <div class="intro"><h1>Plan your <em>next lift.</em></h1>
 <p>Sign in to keep your plan and history on every device.</p></div>
 <section class="authCard" aria-label="Sign in">
 <button class="primary" id="google">Continue with Google</button>
 <p class="authMsg" id="authMsg" role="status"></p>
 </section></div>`;
  const say = (m) => {
    $('authMsg').textContent = m;
    if (m)
      motion(
        $('authMsg'),
        [
          {opacity: 0, transform: 'translateY(-4px)'},
          {opacity: 1, transform: 'none'},
        ],
        220,
      );
  };
  $('google').onclick = async () => {
    $('google').disabled = true;
    say('');
    const m = await webAuth.google();
    $('google').disabled = false;
    say(m);
  };
}
function daysHTML() {
  const G = gyms(),
    c = st.cfg;
  return `<section>${heading('Usual week')}<p class="note">Choose your available lifting days. The plan uses at most 4 a week, never more than 2 in a row.</p>
 <div class="surface">${WEEK.map((d) => {
   const mode = c.days[d].s === 'pref' ? 'pref' : 'rest';
   return `<div class="row wk"><span class="datebox">${DAYS[d]}</span><div class="wkBody">
  <div class="choices">${MODES.map(([k, l]) => `<button aria-label="${DAYS[d]} · ${l}" data-wd="${d}" data-mode="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>
  ${G.length > 1 && mode === 'pref' ? `<select data-wg="${d}" aria-label="${DAYS[d]} gym">${G.map((g) => `<option value="${g.id}" ${gymFor0(d) === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>` : ''}</div></div>`;
 }).join('')}</div></section>
`;
}
function daysWire(v) {
  const c = st.cfg;
  function redraw(selector) {
    const previous = [...v.querySelectorAll('.cd')].map((day) => day.className + day.innerHTML);
    saveCfg();
    vWeek();
    const field = v.querySelector(selector);
    field.focus({preventScroll: true});
    motion(field, [{scale: '.94'}, {scale: '1'}], 260);
    v.querySelectorAll('.cd').forEach((day, i) => {
      if (previous[i] !== day.className + day.innerHTML)
        motion(
          day,
          [
            {opacity: 0.45, scale: '.88'},
            {opacity: 1, scale: '1'},
          ],
          390,
        );
    });
  }
  v.querySelectorAll('[data-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        const {wd, mode} = b.dataset;
        if ((c.days[wd].s === 'pref') === (mode === 'pref')) return;
        c.days[wd].s = mode;
        buzz(6);
        redraw(`[data-wd="${wd}"][data-mode="${mode}"]`);
      }),
  );
  v.querySelectorAll('[data-wg]').forEach(
    (x) =>
      (x.onchange = () => {
        c.days[x.dataset.wg].g = x.value;
        redraw(`[data-wg="${x.dataset.wg}"]`);
      }),
  );
}
function vSetup() {
  const G = gyms();
  v.innerHTML = `<div class="heading"><h1>Gym setup</h1></div>
 <p class="note">Tap a gym to name it and check its equipment. New gyms start with everything selected.</p>
 <section>${heading('Your gyms', G.length < 3 ? `<button class="text" id="addGym">${icon('plus', 16)}Add gym</button>` : '')}
 <div class="surface">${G.map((g) => `<button class="row" data-gid="${g.id}">${icon(g.ic)}<span class="name">${esc(g.name)}<small>${g.eq.length} of ${EQALL.length} items${g.eq.includes('db') ? ' · dumbbells to ' + g.db + ' lb' : ''}</small></span>${icon('right', 17)}</button>`).join('')}</div></section>
 <button class="primary" id="setupDone">Review schedule ${icon('arrow')}</button>
 ${firebaseBackend?.currentUser ? `<p class="note account">${esc(firebaseBackend.currentUser.email || 'Signed in')} · <button class="text" id="signOut">Sign out</button></p>` : ''}`;
  $('setupDone').onclick = () => goTo('week');
  if ($('signOut')) $('signOut').onclick = () => webAuth.signOut();
  if ($('addGym')) $('addGym').onclick = () => gymSheet();
  v.querySelectorAll('[data-gid]').forEach((b) => (b.onclick = () => gymSheet(b.dataset.gid)));
}
const gymFor0 = (d) => (gymById(st.cfg.days[d].g) ? st.cfg.days[d].g : gyms()[0].id);
function gymSheet(id) {
  const old = gymById(id),
    g = old || {
      id: 'g' + Date.now().toString(36),
      name: 'Gym ' + (gyms().length + 1),
      ic: 'pin',
      db: 100,
      eq: [...EQALL],
    };
  sheet(
    old ? 'Edit gym' : 'New gym',
    `<form id="gymForm"><label for="gName">Name</label><div class="nameIc"><button type="button" id="gIc" aria-label="Change icon">${icon(g.ic)}</button><input id="gName" name="name" required maxlength="30" autocomplete="off" value="${esc(g.name)}"></div>
 <label>Heaviest dumbbell (lb)<input name="db" type="number" min="5" step="5" inputmode="numeric" value="${g.db}"></label>
 <div class="heading equipment"><h3>Equipment</h3><button class="text" type="button" id="toggleEq"></button></div>
 ${eqChecks(g.eq)}
 <button class="primary">Save gym</button>${old && gyms().length > 1 ? '<button type="button" class="text" id="rmGym">Remove gym</button>' : ''}</form>`,
  );
  const boxes = [...$('gymForm').querySelectorAll('[name=eq]')];
  const updateEquipment = () => {
    const all = boxes.every((box) => box.checked);
    $('toggleEq').textContent = all ? 'Clear all' : 'Select all';
    $('toggleEq').onclick = () => {
      boxes.forEach((box) => (box.checked = !all));
      updateEquipment();
    };
  };
  $('gymForm').onchange = updateEquipment;
  updateEquipment();
  let ic = g.ic;
  // tap the icon in the name field to cycle it
  $('gIc').onclick = () => {
    const I = ['home', 'work', 'pin'];
    ic = I[(I.indexOf(ic) + 1) % 3];
    $('gIc').innerHTML = icon(ic);
    buzz(6);
    motion($('gIc'), [{scale: 0.7}, {scale: 1}], 220);
  };
  $('gymForm').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    Object.assign(g, {name: f.get('name').trim() || 'Gym', ic, db: Number(f.get('db')) || 100, eq: f.getAll('eq')});
    if (!old) {
      st.cfg.gyms.push(g);
      st.cfg.days.forEach((x) => {
        if (!gymById(x.g)) x.g = gyms()[0].id;
      });
    }
    clearBlockCache();
    saveCfg();
    closeSheet();
    render();
    motion(
      v.querySelector(`[data-gid="${g.id}"]`) || $('place'),
      [{backgroundColor: '#85efd137'}, {backgroundColor: 'transparent'}],
      650,
    );
    toast('Gym saved');
  };
  if ($('rmGym'))
    $('rmGym').onclick = () => {
      sheet(
        'Remove ' + g.name + '?',
        `<p class="note">Its logged sets stay in your history.</p><button class="primary" id="rmYes">Remove gym</button>`,
      );
      $('rmYes').onclick = () => {
        st.cfg.gyms = gyms().filter((x) => x.id !== g.id);
        const g0 = gyms()[0].id;
        st.cfg.days.forEach((x) => {
          if (x.g === g.id) x.g = g0;
        });
        for (const d in st.cfg.gym) if (st.cfg.gym[d] === g.id) delete st.cfg.gym[d];
        saveCfg();
        closeSheet();
        render();
        toast('Gym removed');
      };
    };
}
