// @ts-nocheck
import {add, today} from '../lib/dates.ts';
import {$, esc} from '../lib/dom.ts';
import {EX, MUSC, RIRS} from '../model/data.ts';
import {TT, blocks, curBlock, microNo} from '../model/plan.ts';
import {DEAD, plan} from '../model/schedule.ts';
import {
  buzz,
  exAt,
  exHistory,
  freezeVer,
  pagesOf,
  prescribe,
  prevEntry,
  setSeq,
  slotsOf,
  stepOf,
  toast,
  verdict,
} from '../model/select.ts';
import {doneList, draft, gymFor, saveCfg, saveSess, setDraft, setSx, st, sx} from '../model/store.ts';
import {DEMO, HOW, demoSheet, formView, muscle} from './demo/form.ts';
import {icon, motion} from './icons.ts';
import {histBox, setupRow, setupSheet} from './library.ts';
import {
  closeSheet,
  countSets,
  goTo,
  gymName,
  logged,
  panel,
  preview,
  render,
  selectOne,
  sheet,
  shortDate,
  shortName,
  ssFlow,
  ssPicker,
  timeLabel,
  totalLogged,
  v,
} from './views.ts';
/* Training blocks */
const blockEnd = (b) => b.start + (b.len - b.startMicro + 1) * 4 - 1;
export function timeline() {
  const d = doneList(),
    bl = blocks().filter((b) => blockEnd(b) >= d.length),
    p = plan(Math.max(1, blockEnd(bl.at(-1)) - d.length + 1));
  const at = (i) => (i < d.length ? d[i].date : p[i - d.length]?.date);
  return bl.map((b, i) => ({
    b,
    a: at(b.start),
    z: at(blockEnd(b)),
    dead: i < bl.length - 1 && at(blockEnd(b)) ? [add(at(blockEnd(b)), 1), add(at(blockEnd(b)), DEAD)] : null,
  }));
}
const focusName = (f) => {
  const n = f.map((g) => MUSC[g]);
  return (n.length > 1 ? n.slice(0, -1).join(', ') + ' & ' + n.at(-1) : n[0]) + ' Focus';
};
export function timelineHTML(tl) {
  const cur = curBlock(),
    m = microNo(),
    range = (a, z) => (a && z ? shortDate(a) + ' – ' + shortDate(z) : '');
  return `<div class="surface timeline">${tl.map(({b, a, z, dead}) => `<div class="row tl ${b === cur ? 'current' : ''}" data-blk="${b.id}"><i class="dot"></i><span class="name">${b.name} · ${b.gen ? focusName(b.f1) : 'Overall'}<small>${range(a, z)}</small>${b === cur ? `<span class="bar"><i style="width:${Math.round(((m - b.startMicro + 0.5) / (b.len - b.startMicro + 1)) * 100)}%"></i></span>` : ''}</span>${b === cur ? `<small>Week ${m} of ${b.len}</small>` : ''}</div>${dead ? `<div class="row tl dead" data-dead="${b.id}"><i class="dot"></i><span class="name">Dead week<small>${range(dead[0], dead[1])} · no training</small></span></div>` : ''}`).join('')}</div>`;
}
export function startSess(nx) {
  let s = Object.values(st.sess).find((x) => !x.done && x.started && x.tpl === nx.tpl);
  if (!s) {
    if (!slotsOf(preview({...nx, gym: gymFor(today())})).length) {
      render();
      return toast('No exercises available. Check gym equipment.');
    }
    const id = 's_' + today() + '_' + nx.tpl,
      b = curBlock();
    if (st.sess[id]?.done) return toast('Already logged today');
    s = st.sess[id] = {
      id,
      tpl: nx.tpl,
      date: today(),
      gym: gymFor(today()),
      log: {},
      started: Date.now(),
      blk: b.id,
      micro: microNo(),
    };
    if (b.gen && !st.cfg.frozen?.[b.id]) {
      st.cfg.frozen = {...st.cfg.frozen, [b.id]: b.tpl};
      saveCfg();
    }
    if (freezeVer(b)) saveCfg();
    if (st.cfg.skip[today()]) {
      delete st.cfg.skip[today()];
      saveCfg();
    }
    saveSess(id);
  }
  const first = pagesOf(s).findIndex((pg) => pg.some(({sl, i}) => logged(s, i) < sl.sets));
  if (sx.id !== s.id) {
    setSx({id: s.id, i: first < 0 ? 0 : first});
    setDraft({});
  }
  goTo('sess');
}
export const setName = (sl, k) =>
  sl.sides ? (k % 2 ? 'Right' : 'Left') + (sl.sets > 2 ? ' ' + (1 + (k >> 1)) : '') : 'Set ' + (k + 1);
const pageLeft = (s, pg) => pg.some(({sl, i}) => logged(s, i) < sl.sets);
export const pageRest = (pg) => Math.max(...pg.map((x) => x.sl.rest || 0));
export function renderSess() {
  const s = st.sess[sx.id];
  if (!s || s.done) return goTo('today');
  const pages = pagesOf(s);
  if (!pages.length) {
    toast('Check gym equipment to resume');
    return goTo('today');
  }
  sx.i = Math.min(sx.i, pages.length - 1);
  // a screen is one exercise or a superset pair; its sets run A1, B1, A2, B2…
  const pg = pages[sx.i],
    pair = pg.length > 1,
    seq = setSeq(pg),
    isLogged = ({e, k}) => !!(s.log[s.tpl + ':' + pg[e].i] || [])[k];
  const next = seq.findIndex((x) => !isLogged(x));
  const pos = Math.min(sx.k ?? (next < 0 ? seq.length - 1 : next), seq.length - 1),
    {e: ei, k} = seq[pos];
  const {sl, i, ex} = pg[ei],
    e = EX[ex],
    key = ex + '@' + s.gym;
  const lg = s.log[s.tpl + ':' + i] || [];
  const id = i + '_' + k,
    done = lg[k],
    p = prescribe(s, i, k);
  const L = draft[id + 'L'] ?? done?.load ?? p.load ?? '',
    R = draft[id + 'R'] ?? done?.reps ?? p.reps,
    rv = draft[id + 'I'] ?? done?.rir;
  const stepper = (field, label, value) => `<div class="step">
  <button data-t="${field}" data-add="-1" aria-label="Decrease ${label}">${icon('minus')}</button>
  <label><span>${label}</span><input name="${field}" id="${field}" inputmode="${field === 'L' ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(value)}" placeholder="—"></label>
  <button data-t="${field}" data-add="1" aria-label="Increase ${label}">${icon('plus')}</button></div>`;
  const count = totalLogged(s),
    total = countSets(s),
    last = sx.i === pages.length - 1,
    all = count === total;
  const tabName = ({e: x, k: j}) => (pair ? 'AB'[x] + (j + 1) : setName(sl, j));
  v.className = 'session';
  v.innerHTML = `<header class="sbar"><button class="round" id="back" aria-label="Back to Today">${icon('left')}</button>
 <button id="jump">${TT(s)[s.tpl].name} ${icon('down', 16)}</button><button class="text" id="finish">Finish</button></header>
 <div class="track">${pages
   .map((q, n) => {
     const a = q.reduce((t, x) => t + logged(s, x.i), 0),
       z = q.reduce((t, x) => t + x.sl.sets, 0);
     return `<i data-page="${n}" class="${n === sx.i ? 'on' : ''} ${a >= z ? 'ok' : ''}"><span style="width:${(100 * a) / z}%"></span></i>`;
   })
   .join('')}</div>
 <article id="exercise">
 ${
   pair
     ? `<div class="ssHead" id="exHead" data-ex="${ex}">${ssFlow(pg)}
 ${ssPicker(
   pg,
   ei,
   (x) => esc(EX[x.ex].m),
   (x) =>
     `<span class="ssCount${logged(s, x.i) >= x.sl.sets ? ' ok' : ''}">${logged(s, x.i) >= x.sl.sets ? icon('check', 14) : ''}${logged(s, x.i)}/${x.sl.sets}</span>`,
 )}</div>`
     : `<div class="exerciseHead" id="exHead" data-ex="${ex}">${muscle(e.g, e.delt)}<div><h1>${e.n}</h1><div class="meta">${e.m} · ${gymName(s.gym)} · ${timeLabel(sl.rest)} rest</div></div></div>`
 }
 ${e.uni && !sl.sides ? '<p class="note">Train both sides. Log the weaker side.</p>' : ''}
 <div class="surface logger">
 <div class="pair setTabs${pair ? ' ss' : ''}">${seq.map((x, j) => `<button data-set="${j}" data-e="${x.e}" aria-pressed="${j === pos}">${isLogged(x) ? icon('check', 16) : ''}${tabName(x)}</button>`).join('')}</div>
 <div id="entry">
 <div class="steps">${stepper('L', 'Weight (lb)', L)}${stepper('R', 'Reps', R)}</div>
 <div class="hint">Reps in reserve</div>
 <div class="choices" id="rir">${RIRS.map((r) => `<button data-rir="${r.v}" aria-label="RIR ${r.l}" aria-pressed="${rv === r.v}" class="${p.rir === r.v ? 'goal' : ''}">${r.l}</button>`).join('')}</div>
 <button class="primary" id="log">${icon('check')}${done ? 'Update set' : 'Log set'}</button></div></div>
 ${histBox(
   exHistory(key)
     .filter((x) => x.sid !== s.id)
     .slice()
     .reverse(),
 )}
 ${setupRow(key)}
 ${DEMO[ex] ? `<button class="text cueLine" id="form">${formView.thumbnail(ex, true)}<span><strong>${icon('play', 12)} Exercise form</strong>${esc(HOW[ex]?.s[0] || 'How to do it')}</span>${icon('right', 17)}</button>` : ''}
 <div class="nextBar"><button class="round" id="prev" aria-label="Previous exercise" ${sx.i === 0 ? 'disabled' : ''}>${icon('left')}</button>
 <button class="text" id="list">${icon('list', 18)}${pages.slice(0, sx.i).flat().length + ei + 1}/${pages.flat().length} exercises</button>
 <button id="next">${all ? 'Finish' : last ? 'Unlogged' : 'Next'} ${icon('right', 17)}</button></div>
 </article>`;
  formView.previews(v);
  function move(n, j) {
    if (n < 0 || n >= pages.length) return;
    const dir = n - sx.i,
      swap = !dir && j != null && seq[j]?.e !== ei;
    sx.i = n;
    sx.k = j;
    renderSess();
    buzz(5);
    if (dir) {
      v.scrollTop = 0;
      scrollTo(0, 0);
    }
    motion($(dir ? 'exercise' : swap && !pair ? 'exHead' : 'entry'), [
      {
        opacity: 0.25,
        transform: dir ? `translateX(${Math.sign(dir) * 38}px) rotateY(${-7 * Math.sign(dir)}deg)` : 'translateY(8px)',
      },
      {opacity: 1, transform: 'none'},
    ]);
  }
  $('back').onclick = () => goTo('today');
  $('exSetup').onclick = () => setupSheet(key);
  if ($('form')) $('form').onclick = () => demoSheet(ex);
  $('jump').onclick = $('list').onclick = () => {
    sheet(
      TT(s)[s.tpl].name,
      pages
        .map(
          (q, n) =>
            `<button class="row${q.length > 1 ? ' ssRow' : ''}" data-jump="${n}" aria-current="${n === sx.i}"><span class="name">${q.map((x, m) => (m ? '<i>+</i>' : '') + shortName(x.ex)).join('<br>')}${q.length > 1 ? '<small><em>Superset</em>no rest between</small>' : ''}</span><small>${q.reduce((t, x) => t + logged(s, x.i), 0)}/${q.reduce((t, x) => t + x.sl.sets, 0)}</small>${icon('right', 16)}</button>`,
        )
        .join(''),
    );
    panel.querySelectorAll('[data-jump]').forEach(
      (b) =>
        (b.onclick = () => {
          closeSheet();
          move(+b.dataset.jump);
        }),
    );
  };
  $('prev').onclick = () => move(sx.i - 1);
  $('next').onclick = () => (all ? finish(s) : move(last ? pages.findIndex((q) => pageLeft(s, q)) : sx.i + 1));
  $('finish').onclick = () => {
    if (!count) return toast('Log a set before finishing');
    if (all) return finish(s);
    sheet(
      'Finish session?',
      `<p class="note">${count} of ${total} sets logged. Unlogged sets will be skipped.</p><button class="primary" id="confirmFinish">Finish session</button>`,
    );
    $('confirmFinish').onclick = () => finish(s);
  };
  v.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => move(sx.i, +b.dataset.set)));
  // tapping A or B jumps to that exercise's next set
  v.querySelectorAll('[data-pick]').forEach(
    (b) =>
      (b.onclick = () => {
        const n = +b.dataset.pick,
          j = seq.findIndex((x) => x.e === n && !isLogged(x));
        move(sx.i, j < 0 ? seq.findLastIndex((x) => x.e === n) : j);
      }),
  );
  for (const t of ['L', 'R']) {
    $(t).oninput = () => {
      draft[id + t] = $(t).value;
    };
    $(t).onfocus = () => $(t).select();
    $(t).onkeydown = (ev) => {
      if (ev.key === 'Enter') $(t).blur();
    };
  }
  v.querySelectorAll('[data-t]').forEach(
    (b) =>
      (b.onclick = () => {
        const t = b.dataset.t,
          inp = $(t),
          inc = t === 'L' ? stepOf(key) : 1;
        const val = Number(inp.value.replace(',', '.')) || 0;
        draft[id + t] = inp.value = Math.max(
          t === 'L' ? 0 : 1,
          Math.round((val + inc * Number(b.dataset.add)) * 10) / 10,
        );
        buzz(6);
        motion(inp, [{transform: 'scale(1.17)'}, {transform: 'none'}], 200);
      }),
  );
  v.querySelectorAll('[data-rir]').forEach(
    (b) =>
      (b.onclick = () => {
        draft[id + 'I'] = +b.dataset.rir;
        selectOne(b);
      }),
  );
  $('log').onclick = () => {
    const load = Number($('L').value.replace(',', '.')),
      reps = Number($('R').value),
      rir = draft[id + 'I'] ?? done?.rir;
    if (!$('L').value.trim() || !Number.isFinite(load) || load < 0) {
      $('L').focus();
      return toast('Enter a weight in lb');
    }
    if (!Number.isInteger(reps) || reps < 1) {
      $('R').focus();
      return toast('Enter whole reps');
    }
    if (rir == null) {
      motion($('rir'), [{transform: 'translateX(-6px)'}, {transform: 'translateX(6px)'}, {transform: 'none'}]);
      return toast('Choose reps in reserve');
    }
    s.log[s.tpl + ':' + i] = lg;
    lg[k] = {load, reps, rir, ts: Date.now()};
    s.ex = {...s.ex, [i]: ex};
    for (const t of ['L', 'R', 'I']) delete draft[id + t];
    saveSess(s.id);
    buzz([10, 40, 18]);
    const completed = sx.i,
      remaining = pages.findIndex((q) => pageLeft(s, q));
    if (!done && remaining >= 0) {
      // next set on this screen (wrapping, so a skipped set isn't lost), else the next screen with sets left
      const here = [...seq.slice(pos + 1), ...seq.slice(0, pos)].find((x) => !isLogged(x)),
        following = pages.findIndex((q, n) => n > sx.i && pageLeft(s, q));
      move(here ? sx.i : following < 0 ? remaining : following, here ? seq.indexOf(here) : undefined);
      if (pair && here) toast(here.e !== ei && ei === 0 ? 'Straight to B, no rest' : 'Rest ' + timeLabel(pageRest(pg)));
    } else {
      renderSess();
      toast(done ? 'Set updated' : 'All sets logged');
    }
    if (!done) {
      motion(v.querySelectorAll('.track i span')[completed], [{transform: 'scaleX(.1)'}, {transform: 'none'}], 420);
      motion($('list'), [{transform: 'scale(1.15)'}, {transform: 'none'}]);
    }
    motion($('log'), [{transform: 'scale(.95)'}, {transform: 'scale(1.015)'}, {transform: 'none'}]);
  };
  let start;
  $('exercise').ontouchstart = (ev) => {
    start = ev.touches.length === 1 && !ev.target.closest('input,button') ? ev.touches[0] : null;
  };
  $('exercise').ontouchend = (ev) => {
    if (!start) return;
    const end = ev.changedTouches[0],
      dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.8) move(sx.i - Math.sign(dx));
  };
}
function finish(s) {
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
  sheet(
    TT(s)[s.tpl].name + ' complete',
    `<div class="celebrate">${icon('check', 42)}</div>
 <p class="summary">${totalLogged(s)} sets · ${gymName(s.gym)}</p>
 ${up + same + down ? `<p class="summary">${up} improved · ${same} matched · ${down} below last</p>` : ''}
 <button class="primary" id="done">Done</button>`,
  );
  $('done').onclick = closeSheet;
}
