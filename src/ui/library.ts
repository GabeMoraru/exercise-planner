// @ts-nocheck
import {$, esc} from '../lib/dom.ts';
import {EX, MUSC, rirLabel} from '../model/data.ts';
import {buzz, exHistory, fmtL, sparkPts, stations, stepOf, strength, toast} from '../model/select.ts';
import {gyms, isVisit, saveCfg, st} from '../model/store.ts';
import {HOW, demoPlayer, demoStart, exCues, formView} from './demo/form.ts';
import {icon, motion, revealRows} from './icons.ts';
import {closeSheet, gymIcon, gymName, names, panel, render, sheet, shortDate, tabs, v} from './views.ts';
/* Exercises: one list across gyms. An exercise's sheet holds its form demo, and per gym its machine setup and history. */
export let hg = '',
  query = '',
  muscleFilter = '';
// field keys stay as saved; labels are display only
const SETUPL = {Seat: 'Seat height', Cable: 'Cable height', Back: 'Back pad', Pad: 'Leg or arm pad'};
// gyms an exercise is planned or logged at, most recently trained first
function exGyms(ex) {
  const gs = stations()
    .filter(([, o]) => o.ex === ex)
    .map(([k, o]) => ({k, g: o.g, h: exHistory(k)}));
  return gs.sort(
    (a, b) => isVisit(a.g) - isVisit(b.g) || (b.h.at(-1)?.date || '').localeCompare(a.h.at(-1)?.date || ''),
  );
}
export function vLibrary() {
  const exercises = [...new Set(stations().map(([, o]) => o.ex))];
  const groups = Object.keys(MUSC).filter((g) => exercises.some((ex) => EX[ex].g === g));
  if (!groups.includes(muscleFilter)) muscleFilter = '';
  v.innerHTML = `<h1>${tabs.hist}</h1>
 <div class="tools"><label class="search">${icon('search')}<input id="query" autocomplete="off" type="search" placeholder="Search exercises" aria-label="Find an exercise" value="${esc(query)}"></label>
 <select id="muscleFilter" aria-label="Filter by muscle"><option value="">All muscles</option>${groups.map((g) => `<option value="${g}" ${g === muscleFilter ? 'selected' : ''}>${MUSC[g]}</option>`).join('')}</select></div>
 <p id="resultCount" role="status"></p>
 <div id="matches" class="surface"></div>`;
  function populate(typing = false) {
    const q = query.toLowerCase().trim();
    const list = exercises.filter(
      (ex) =>
        (!muscleFilter || EX[ex].g === muscleFilter) &&
        [names[ex], EX[ex].n, EX[ex].m, MUSC[EX[ex].g]].join(' ').toLowerCase().includes(q),
    );
    $('resultCount').textContent = list.length + ' exercise' + (list.length === 1 ? '' : 's');
    $('matches').innerHTML = list
      .map((ex) => {
        const e = EX[ex],
          top = exGyms(ex)[0],
          h = top?.h || [],
          last = h.at(-1),
          pts = sparkPts(h);
        const info = last
          ? last.sets.map((x) => fmtL(x.load) + ' lb × ' + x.reps).join(' / ') + ' · ' + shortDate(last.date)
          : e.m + ' · No sets yet';
        return `<button class="row" data-x="${ex}">${formView.thumbnail(ex)}<span class="name">${esc(names[ex] || e.n)}<small>${esc(info)}</small></span>
   ${pts ? `<svg aria-label="Estimated strength" class="spark" viewBox="0 0 90 34"><polyline pathLength="1" points="${pts}" fill="none" stroke="currentColor" stroke-width="3"/></svg>` : ''}${icon('right', 17)}</button>`;
      })
      .join('');
    if (!list.length) {
      $('matches').innerHTML =
        '<div class="empty">No matching exercises.<br><button class="text" id="clearFilters">Clear search and filters</button></div>';
      $('clearFilters').onclick = () => {
        query = muscleFilter = '';
        vLibrary();
        $('query').focus();
      };
    }
    if (typing) motion($('resultCount'), [{color: '#85efd1'}, {color: 'var(--muted)'}], 320);
    else revealRows($('matches'));
    formView.previews($('matches'));
    $('matches')
      .querySelectorAll('[data-x]')
      .forEach((b) => (b.onclick = () => exSheet(b.dataset.x)));
  }
  populate();
  $('muscleFilter').onchange = (e) => {
    muscleFilter = e.target.value;
    populate();
  };
  $('query').oninput = (e) => {
    query = e.target.value;
    populate(true);
  };
}
function exSheet(ex, g, how) {
  const e = EX[ex],
    gs = exGyms(ex),
    cur = gs.find((x) => x.g === g) || gs[0];
  const k = cur?.k || ex + '@' + (g || gyms()[0].id),
    h = exHistory(k).slice().reverse(),
    back = () => exSheet(ex, cur?.g, 'back');
  sheet(
    e.n,
    `<p class="note">${esc(HOW[ex]?.w || e.m)}</p>${demoPlayer(ex)}
 ${exCues(ex)}
 ${gs.length > 1 ? `<div class="pair exGym">${gs.map((x) => `<button data-xg="${x.g}" aria-pressed="${x === cur}">${icon(gymIcon(x.g), 18)}${gymName(x.g)}${isVisit(x.g) ? ' ' + shortDate(x.g.slice(2)) : ''}</button>`).join('')}</div>` : `<p class="note">${gymName(cur?.g)}</p>`}
 ${setupRow(k)}
 ${trend(exHistory(k))}${histTable(h)}`,
    how,
  );
  demoStart();
  $('exSetup').onclick = () => setupSheet(k, back);
  panel.querySelectorAll('[data-xg]').forEach((b) => (b.onclick = () => exSheet(ex, b.dataset.xg, 'swap')));
}
// nothing saved: one line with the weight step; saved: a tile per value (and the step), sharing the card's width
export const setupRow = (k) => {
  const saved = Object.entries(st.cfg.setup[k] || {}).filter(([, v]) => v),
    step = stepOf(k) + ' lb';
  const body = saved.length
    ? `<span class="setupVals">${[...saved.map(([a, b]) => [SETUPL[a] || a, b]), ['Weight step', step]].map(([a, b]) => `<span><small>${esc(a)}</small><b>${esc(b)}</b></span>`).join('')}</span>`
    : `<small>No seat or pad settings · ${step} steps</small>`;
  return `<button class="row setupRow${saved.length ? ' filled' : ''}" id="exSetup">${icon('gear')}<span class="name">Machine setup${body}</span>${icon('right', 17)}</button>`;
};
// an exercise card's history at one gym (newest first): the latest session, the rest folded away
export const histBox = (h) =>
  `<section class="histBox"><div class="hint">History</div>${h.length ? histTable(h.slice(0, 1)) + (h.length > 1 ? `<details><summary>${h.length - 1} more ${icon('down', 15)}</summary>${histTable(h.slice(1), 1)}${trend(h.slice().reverse())}</details>` : '') : '<p class="empty">Your first logged day will appear here.</p>'}</section>`;
// newest first; pass a slice to show only recent sessions
const histTable = (h, noHead) =>
  h.length
    ? `<table>${noHead ? '' : '<thead><tr><th>Date</th><th>lb × reps</th><th>RIR</th></tr></thead>'}<tbody>
 ${h
   .map(
     (x) => `<tr><td>${shortDate(x.date)}${x.base ? '<small>Before app</small>' : ''}</td>
 <td>${x.sets.map((s) => (s.load == null ? s.reps + ' reps' : fmtL(s.load) + ' × ' + s.reps)).join('<br>')}</td><td>${x.sets.map((s) => rirLabel(s.rir)).join('<br>')}</td></tr>`,
   )
   .join('')}</tbody></table>`
    : '<p class="empty">Your first logged day will appear here.</p>';
function trend(h) {
  if (h.length < 2) return '';
  const pts = sparkPts(h, 300, 80),
    last = h.at(-1),
    x = last.sets[0];
  return `<div class="trend">
 <div class="hint">Estimated strength <strong>${fmtL(strength(x.load, x.reps, x.rir))} lb</strong></div>
 <svg viewBox="0 0 300 80" aria-hidden="true">
  <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#78e1c3" stop-opacity=".24"/><stop offset="1" stop-color="#78e1c3" stop-opacity="0"/></linearGradient></defs>
  <polygon points="3,80 ${pts} 297,80" fill="url(#area)"/>
  <polyline pathLength="1" points="${pts}" fill="none" stroke="var(--mint)" stroke-width="2.5"/>
 </svg><div class="hint"><small>${shortDate(h[0].date)}</small><small>${shortDate(last.date)}</small></div></div>`;
}
export function setupSheet(k, back) {
  const [ex, g] = k.split('@'),
    su = {Seat: '', Back: '', Pad: '', Cable: '', Handle: '', Other: '', ...st.cfg.setup[k]};
  sheet(
    EX[ex].n,
    `<p class="note">${gymName(g)} · Machine setup</p><form id="machine">
 <div class="fields">${Object.keys(su)
   .map((f) => `<label>${esc(SETUPL[f] || f)}<input autocomplete="off" name="${esc(f)}" value="${esc(su[f])}"></label>`)
   .join('')}</div>
 <label>Weight increment (lb)<input name="step" required type="number" min="0.1" step="0.1" inputmode="decimal" value="${stepOf(k)}"></label>
 <button class="primary">Save settings</button></form>`,
  );
  $('machine').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    st.cfg.steps[k] = Number(data.get('step'));
    data.delete('step');
    st.cfg.setup[k] = Object.fromEntries([...data].map(([a, b]) => [a, b.trim()]));
    saveCfg();
    toast('Settings saved');
    buzz(12);
    render();
    if (back) back();
    else closeSheet();
  };
  // the sheet's X returns to the exercise card it came from
  if (back) $('shClose').onclick = back;
}
