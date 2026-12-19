<script lang="ts">
  import {goTo} from '../../app/navigation.ts';
  import {nextWorkout, startSess} from '../../app/session.ts';
  import {openSheet} from '../../app/sheet.svelte.ts';
  import {syncWidget} from '../../app/widget.ts';
  import {today} from '../../lib/clock.svelte.ts';
  import {dow, nice, pd} from '../../lib/dates.ts';
  import {toast} from '../../lib/feedback.svelte.ts';
  import {DAYS, TPL} from '../../model/data.ts';
  import {blockOf, preview, templatesOf} from '../../model/plan.svelte.ts';
  import {plan} from '../../model/schedule.svelte.ts';
  import {countSets, slotsOf} from '../../model/select.svelte.ts';
  import {gymFor, gymName, isVisit, liveSession, saveCfg, store, totalLogged} from '../../model/store.svelte.ts';
  import type {PlannedSession} from '../../model/types.ts';
  import {dumbbell} from '../art/dumbbell.ts';
  import Contours from '../Contours.svelte';
  import Icon from '../Icon.svelte';
  import {pulse, reveal} from '../motion.ts';
  import ExerciseRows from '../parts/ExerciseRows.svelte';
  import {openGymSheet} from '../sheets/gym.ts';
  import {chooseGym} from '../sheets/gymChoice.ts';
  import UpcomingSheet from '../sheets/UpcomingSheet.svelte';
  import {openProgress} from '../sheets/index.ts';
  import {points} from '../../model/points.svelte.ts';

  const live = $derived(liveSession());
  const planned = $derived(plan(4));
  const next = $derived(live || planned[0]);
  const session = $derived(live || (next ? preview(next as PlannedSession) : null));
  const isToday = $derived(session?.date === today());
  const early = $derived(!live && !isToday);
  const upcoming = $derived(planned.slice(1));
  const slotCount = $derived(session ? slotsOf(session).length : 0);
  const allSets = $derived(session ? countSets(session) : 0);
  const block = $derived(session ? blockOf(session) : null);

  $effect(() => {
    if (session) syncWidget(session);
  });
  function start() {
    if (!next) return;
    if (early) chooseGym(gymFor(today()), undefined, () => startSess(next));
    else startSess(next);
  }
  function skipToday() {
    const skippedDate = today();
    store.cfg.skip[skippedDate] = 1;
    saveCfg();
    const moved = nextWorkout();
    toast(moved ? `${moved.name} moved to ${moved.day}` : 'Moved to the next available day', {
      action_label: 'Undo',
      on_action: () => {
        delete store.cfg.skip[skippedDate];
        saveCfg();
      },
    });
  }
  function openUpcoming(n: number) {
    const x = preview(upcoming[n] as PlannedSession, n + 1);
    openSheet(templatesOf(x)[x.tpl].name, UpcomingSheet, {session: x});
  }
  const progress = $derived(points());
</script>

{#snippet title()}
  <div class="heading">
    <h1>Today</h1>
    <button class="text" id="date" onclick={() => goTo('week')}><Icon name="week" size={17} />{nice(today())}</button>
  </div>
  {#if progress.week.target}
    <!-- this week against its target at a glance; opens Progress -->
    <button class="weekChip" id="weekChip" onclick={() => openProgress()}>
      <span class="weekPips" aria-hidden="true">
        {#each {length: progress.week.target}, k (k)}<i class={[k < progress.week.done && 'on']}></i>{/each}
      </span>
      <span use:pulse={progress.week.done}>
        {progress.week.done >= progress.week.target
          ? 'Week on target'
          : `${progress.week.done} of ${progress.week.target} this week`}
      </span>
      {#if progress.streak}<span class="chipStreak"><Icon name="flame" size={14} />{progress.streak}</span>{/if}
    </button>
  {/if}
{/snippet}

{#if !next || !session || !block}
  <div>
    {@render title()}
    <p class="empty">No days available this week.</p>
    <button class="primary" id="openWeek" onclick={() => goTo('week')}>Edit schedule</button>
  </div>
{:else}
  {@const noExercises = !slotCount}
  <div class="overview">
    {@render title()}
    <section class="hero">
      <Contours />
      <button class="model" aria-label="Rotate dumbbell">
        <canvas width="912" height="768" {@attach dumbbell}></canvas>
      </button>
      <div class="copy">
        <h2 id="heroName" use:pulse={session.tpl}>{templatesOf(session)[session.tpl].name}</h2>
        {#if early}<p class="when" id="heroWhen">{nice(session.date)}</p>{/if}
        {#if live || isToday}
          <button class="place" id="place" use:pulse={session.gym} onclick={() => chooseGym(session.gym, live)}>
            <Icon name="pin" size={17} />{gymName(session.gym)}<Icon
              name={live && totalLogged(live) ? 'lock' : 'down'}
              size={15}
            />
          </button>
        {:else}
          <span class="place"><Icon name="pin" size={17} />{gymName(session.gym)}</span>
        {/if}
        <div class="counts" id="heroCounts" use:pulse={slotCount + ':' + allSets}>
          {slotCount} exercises <i></i>
          {live ? totalLogged(live) + '/' : ''}{allSets} sets
        </div>
      </div>
      {#if noExercises && !early}
        <button class="start" id="start" onclick={() => chooseGym(session.gym, live)}>
          Change gym <Icon name="arrow" />
        </button>
      {:else}
        <button class="start" id="start" onclick={start}>
          <Icon name="play" size={18} />{live ? 'Resume session' : early ? 'Start early' : 'Start session'}
        </button>
      {/if}
    </section>
    {#if isToday && !live}<button class="text skipDay" id="skipT" onclick={skipToday}>Can’t train today?</button>{/if}
    <section class="up">
      <div class="heading">
        <h2>Up next</h2>
        <button class="text" id="openWeek" onclick={() => goTo('week')}>
          Schedule <Icon name="arrow" size={16} />
        </button>
      </div>
      <div class="surface">
        {#each upcoming as x, i (x.date)}
          <button class="row" data-next={i} id="up{x.date}" onclick={() => openUpcoming(i)}>
            <span class="datebox">{DAYS[dow(x.date)]}<b>{pd(x.date).getDate()}</b></span><span class="name">
              {TPL[x.tpl].name}<small>{gymName(x.gym)}</small>
            </span><span class="tag {x.tpl[0]}">{countSets(preview(x as PlannedSession, i + 1))} sets</span><Icon
              name="right"
              size={17}
            />
          </button>
        {:else}
          <p class="empty">No later sessions planned</p>
        {/each}
      </div>
    </section>
  </div>
  <section class="plan">
    <div class="heading">
      <h2>Session plan</h2>
      <small class="weekMeter">
        Week {session.micro} of {block.len}<span aria-hidden="true">
          {#each {length: block.len}, i (i)}<i
              style="--i:{i}"
              class={i + 1 < session.micro ? 'elapsed' : i + 1 === session.micro ? 'active' : ''}
            ></i>{/each}
        </span>
      </small>
    </div>
    <div class="surface" use:reveal>
      {#if noExercises}
        <p class="empty">
          No exercises match this gym’s equipment.<br /><button
            class="text"
            id="fixGym"
            onclick={() => (isVisit(session.gym) ? chooseGym(session.gym, live) : openGymSheet(session.gym))}
          >
            Edit equipment
          </button>
        </p>
      {:else}
        <ExerciseRows {session} />
      {/if}
    </div>
  </section>
{/if}
