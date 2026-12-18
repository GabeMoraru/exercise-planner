<script lang="ts">
  import {tick} from 'svelte';
  import {goTo} from '../../app/navigation.ts';
  import {finish} from '../../app/session.ts';
  import {openSheet} from '../../app/sheet.svelte.ts';
  import {ui} from '../../app/ui.svelte.ts';
  import {timeLabel} from '../../lib/dates.ts';
  import {buzz, toast} from '../../lib/feedback.svelte.ts';
  import {animate} from '../../lib/motion.ts';
  import {EX, RIRS} from '../../model/data.ts';
  import {HOW} from '../../model/how.ts';
  import {templatesOf} from '../../model/plan.svelte.ts';
  import {countSets, exHistory, pagesOf, prescribe, setSeq, stepOf} from '../../model/select.svelte.ts';
  import {gymName, loggedSets, saveSess, store, totalLogged} from '../../model/store.svelte.ts';
  import type {Session, SlotView} from '../../model/types.ts';
  import {DEMO} from '../demo/form.ts';
  import Muscle from '../demo/Muscle.svelte';
  import RepPreview from '../demo/RepPreview.svelte';
  import Icon from '../Icon.svelte';
  import {pill} from '../motion.ts';
  import HistBox from '../parts/HistBox.svelte';
  import SetupRow from '../parts/SetupRow.svelte';
  import SsFlow from '../parts/SsFlow.svelte';
  import SsPicker from '../parts/SsPicker.svelte';
  import {setName} from '../setName.ts';
  import {demoSheet, openMachineSetup} from '../sheets/index.ts';
  import FinishSheet from '../sheets/FinishSheet.svelte';
  import JumpSheet from '../sheets/JumpSheet.svelte';

  const s = $derived(ui.session.id ? store.sess[ui.session.id] : undefined);
  const pages = $derived(s ? pagesOf(s) : []);
  $effect(() => {
    if (!s || s.done) goTo('today');
    else if (!pages.length) {
      toast('Check gym equipment to resume');
      goTo('today');
    }
  });
  // a screen is one exercise or a superset pair; its sets run A1, B1, A2, B2…
  const pageIndex = $derived(Math.max(0, Math.min(ui.session.page, pages.length - 1)));
  const pg = $derived(pages[pageIndex] as SlotView[] | undefined);
  // swipe between screens
  let touchStart: Touch | null = null;
</script>

{#if s && !s.done && pg}
  {@render logger(s, pg)}
{/if}

{#snippet logger(s: Session, pg: SlotView[])}
  {@const pair = pg.length > 1}
  {@const seq = setSeq(pg)}
  {@const isLogged = ({e, k}: {e: number; k: number}) => !!(s.log[s.tpl + ':' + pg[e].i] || [])[k]}
  {@const next = seq.findIndex((x) => !isLogged(x))}
  {@const pos = Math.min(ui.session.set ?? (next < 0 ? seq.length - 1 : next), seq.length - 1)}
  {@const {e: ei, k} = seq[pos]}
  {@const {sl, i, ex} = pg[ei]}
  {@const e = EX[ex]}
  {@const key = ex + '@' + s.gym}
  {@const lg = s.log[s.tpl + ':' + i] || []}
  {@const id = i + '_' + k}
  {@const done = lg[k]}
  {@const p = prescribe(s, i, k)}
  {@const L = ui.draft[id + 'L'] ?? done?.load ?? p.load ?? ''}
  {@const R = ui.draft[id + 'R'] ?? done?.reps ?? p.reps}
  {@const rv = ui.draft[id + 'I'] ?? done?.rir}
  {@const count = totalLogged(s)}
  {@const total = countSets(s)}
  {@const last = pageIndex === pages.length - 1}
  {@const all = count === total}
  {@const pageLeft = (q: SlotView[]) => q.some((x) => loggedSets(s, x.i) < x.sl.sets)}
  {@const tabName = ({e: x, k: j}: {e: number; k: number}) => (pair ? 'AB'[x] + (j + 1) : setName(sl, j))}
  {@const move = (n: number, j?: number, fromExercise = ei) => {
    if (n < 0 || n >= pages.length) return;
    const dir = n - pageIndex,
      swap = !dir && j != null && seq[j]?.e !== fromExercise;
    ui.session.page = n;
    ui.session.set = j;
    buzz(5);
    if (dir) scrollTo(0, 0);
    tick().then(() =>
      animate(document.getElementById(dir ? 'exercise' : swap && !pair ? 'exHead' : 'entry'), [
        {
          opacity: 0.25,
          transform: dir
            ? `translateX(${Math.sign(dir) * 38}px) rotateY(${-7 * Math.sign(dir)}deg)`
            : 'translateY(8px)',
        },
        {opacity: 1, transform: 'none'},
      ]),
    );
  }}
  {@const field = (t: 'L' | 'R') => document.getElementById(t) as HTMLInputElement}
  {@const step = (t: 'L' | 'R', sign: number) => {
    const inp = field(t),
      inc = t === 'L' ? stepOf(key) : 1;
    const val = Number(inp.value.replace(',', '.')) || 0;
    ui.draft[id + t] = inp.value = String(Math.max(t === 'L' ? 0 : 1, Math.round((val + inc * sign) * 10) / 10));
    buzz(6);
    animate(inp, [{transform: 'scale(1.17)'}, {transform: 'none'}], 200);
  }}
  {@const log = () => {
    // {@const} values are live: take the set being logged before the log changes them
    const at = {pos, ei, k, i, ex, id, done, seq, page: pageIndex};
    const load = Number(field('L').value.replace(',', '.')),
      reps = Number(field('R').value),
      rir = (ui.draft[at.id + 'I'] as number | undefined) ?? at.done?.rir;
    if (!field('L').value.trim() || !Number.isFinite(load) || load < 0) {
      field('L').focus();
      return toast('Enter a weight in lb');
    }
    if (!Number.isInteger(reps) || reps < 1) {
      field('R').focus();
      return toast('Enter whole reps');
    }
    if (rir == null) {
      animate(document.getElementById('rir'), [
        {transform: 'translateX(-6px)'},
        {transform: 'translateX(6px)'},
        {transform: 'none'},
      ]);
      return toast('Choose reps in reserve');
    }
    const slotKey = s.tpl + ':' + at.i;
    s.log[slotKey] ??= [];
    s.log[slotKey][at.k] = {load, reps, rir, ts: Date.now()};
    s.ex = {...s.ex, [at.i]: at.ex};
    for (const t of ['L', 'R', 'I']) delete ui.draft[at.id + t];
    saveSess(s.id);
    buzz([10, 40, 18]);
    const completed = at.page,
      remaining = pages.findIndex(pageLeft);
    if (!at.done && remaining >= 0) {
      // next set on this screen (wrapping, so a skipped set isn't lost), else the next screen with sets left
      const here = [...at.seq.slice(at.pos + 1), ...at.seq.slice(0, at.pos)].find((x) => !isLogged(x)),
        following = pages.findIndex((q, n) => n > at.page && pageLeft(q));
      move(here ? at.page : following < 0 ? remaining : following, here ? at.seq.indexOf(here) : undefined, at.ei);
      if (pair && here)
        toast(
          here.e !== at.ei && at.ei === 0
            ? 'Straight to B, no rest'
            : 'Rest ' + timeLabel(Math.max(...pg.map((x) => x.sl.rest || 0))),
        );
    } else toast(at.done ? 'Set updated' : 'All sets logged');
    tick().then(() => {
      if (!at.done) {
        animate(
          document.querySelectorAll('.track i span')[completed],
          [{transform: 'scaleX(.1)'}, {transform: 'none'}],
          420,
        );
        animate(document.getElementById('list'), [{transform: 'scale(1.15)'}, {transform: 'none'}]);
      }
      animate(document.getElementById('log'), [
        {transform: 'scale(.95)'},
        {transform: 'scale(1.015)'},
        {transform: 'none'},
      ]);
    });
  }}
  {@const jump = () =>
    openSheet(templatesOf(s)[s.tpl].name, JumpSheet, {
      session: s,
      pages,
      current: pageIndex,
      onjump: (n: number) => move(n),
    })}

  <header class="sbar">
    <button class="round" id="back" aria-label="Back to Today" onclick={() => goTo('today')}>
      <Icon name="left" />
    </button>
    <button id="jump" onclick={jump}>{templatesOf(s)[s.tpl].name} <Icon name="down" size={16} /></button><button
      class="text"
      id="finish"
      onclick={() => {
        if (!count) return toast('Log a set before finishing');
        if (all) return finish(s);
        openSheet('Finish session?', FinishSheet, {count, total, onconfirm: () => finish(s)});
      }}
    >
      Finish
    </button>
  </header>
  <div class="track">
    {#each pages as q, n (n)}
      {@const a = q.reduce((t, x) => t + loggedSets(s, x.i), 0)}
      {@const z = q.reduce((t, x) => t + x.sl.sets, 0)}
      <i data-page={n} class={[n === pageIndex && 'on', a >= z && 'ok']}>
        <span style="width:{(100 * a) / z}%"></span>
      </i>
    {/each}
  </div>
  <article
    id="exercise"
    ontouchstart={(ev) => {
      touchStart = ev.touches.length === 1 && !(ev.target as Element).closest('input,button') ? ev.touches[0] : null;
    }}
    ontouchend={(ev) => {
      const start = touchStart;
      if (!start) return;
      const end = ev.changedTouches[0],
        dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.8)
        move(pageIndex - Math.sign(dx));
    }}
  >
    {#if pair}
      <div class="ssHead" id="exHead" data-ex={ex}>
        <SsFlow page={pg} />
        <SsPicker
          page={pg}
          selected={ei}
          onpick={(n) => {
            const j = seq.findIndex((x) => x.e === n && !isLogged(x));
            move(pageIndex, j < 0 ? seq.findLastIndex((x) => x.e === n) : j);
          }}
        >
          {#snippet meta(x)}{EX[x.ex].m}{/snippet}
          {#snippet side(x)}
            {@const n = loggedSets(s, x.i)}
            <span class={['ssCount', n >= x.sl.sets && 'ok']}>
              {#if n >= x.sl.sets}<Icon name="check" size={14} />{/if}{n}/{x.sl.sets}
            </span>
          {/snippet}
        </SsPicker>
      </div>
    {:else}
      <div class="exerciseHead" id="exHead" data-ex={ex}>
        <Muscle group={e.g} delt={e.delt} />
        <div>
          <h1>{e.n}</h1>
          <div class="meta">{e.m} · {gymName(s.gym)} · {timeLabel(sl.rest)} rest</div>
        </div>
      </div>
    {/if}
    {#if e.uni && !sl.sides}<p class="note">Train both sides. Log the weaker side.</p>{/if}
    <div class="surface logger">
      <div class={['pair setTabs', pair && 'ss']} use:pill>
        {#each seq as x, j (j)}
          <button data-set={j} data-e={x.e} aria-pressed={j === pos} onclick={() => move(pageIndex, j)}>
            {#if isLogged(x)}<Icon name="check" size={16} />{/if}{tabName(x)}
          </button>
        {/each}
      </div>
      <div id="entry">
        <div class="steps">
          {@render stepper('L', 'Weight (lb)', L)}{@render stepper('R', 'Reps', R)}
        </div>
        <div class="hint">Reps in reserve</div>
        <div class="choices" id="rir" use:pill>
          {#each RIRS as r (r.v)}
            <button
              data-rir={r.v}
              aria-label="RIR {r.l}"
              aria-pressed={rv === r.v}
              class={p.rir === r.v ? 'goal' : ''}
              onclick={() => {
                ui.draft[id + 'I'] = r.v;
                buzz(6);
              }}
            >
              {r.l}
            </button>
          {/each}
        </div>
        <button class="primary" id="log" onclick={log}><Icon name="check" />{done ? 'Update set' : 'Log set'}</button>
      </div>
    </div>
    <HistBox
      history={exHistory(key)
        .filter((x) => x.sid !== s.id)
        .slice()
        .reverse()}
    />
    <SetupRow station={key} onclick={() => openMachineSetup(key)} />
    {#if DEMO[ex]}
      <button class="text cueLine" id="form" onclick={() => demoSheet(ex)}>
        <RepPreview key={ex} live /><span>
          <strong><Icon name="play" size={12} /> Exercise form</strong>{HOW[ex]?.s[0] || 'How to do it'}
        </span><Icon name="right" size={17} />
      </button>
    {/if}
    <div class="nextBar">
      <button
        class="round"
        id="prev"
        aria-label="Previous exercise"
        disabled={pageIndex === 0}
        onclick={() => move(pageIndex - 1)}
      >
        <Icon name="left" />
      </button>
      <button class="text" id="list" onclick={jump}>
        <Icon name="list" size={18} />{pages.slice(0, pageIndex).flat().length + ei + 1}/{pages.flat().length} exercises
      </button>
      <button id="next" onclick={() => (all ? finish(s) : move(last ? pages.findIndex(pageLeft) : pageIndex + 1))}>
        {all ? 'Finish' : last ? 'Unlogged' : 'Next'}
        <Icon name="right" size={17} />
      </button>
    </div>
  </article>

  {#snippet stepper(t: 'L' | 'R', label: string, value: string | number)}
    <div class="step">
      <button data-t={t} data-add="-1" aria-label="Decrease {label}" onclick={() => step(t, -1)}>
        <Icon name="minus" />
      </button>
      <label>
        <span>{label}</span><input
          name={t}
          id={t}
          inputmode={t === 'L' ? 'decimal' : 'numeric'}
          autocomplete="off"
          {value}
          placeholder="—"
          oninput={(ev) => (ui.draft[id + t] = ev.currentTarget.value)}
          onfocus={(ev) => ev.currentTarget.select()}
          onkeydown={(ev) => {
            if (ev.key === 'Enter') ev.currentTarget.blur();
          }}
        />
      </label>
      <button data-t={t} data-add="1" aria-label="Increase {label}" onclick={() => step(t, 1)}>
        <Icon name="plus" />
      </button>
    </div>
  {/snippet}
{/snippet}
