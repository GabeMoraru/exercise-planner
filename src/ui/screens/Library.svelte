<script lang="ts">
  import {tick} from 'svelte';
  import {TABS, ui} from '../../app/ui.svelte.ts';
  import {shortDate} from '../../lib/dates.ts';
  import {fmtL} from '../../lib/format.ts';
  import {animate} from '../../lib/motion.ts';
  import {EX, MUSC} from '../../model/data.ts';
  import {sparkPts, stations} from '../../model/select.svelte.ts';
  import type {MuscleGroup} from '../../model/types.ts';
  import RepPreview from '../demo/RepPreview.svelte';
  import Icon from '../Icon.svelte';
  import {reveal, revealRows} from '../motion.ts';
  import {SHORT_NAMES} from '../names.ts';
  import {exGyms, openExerciseSheet} from '../sheets/exercise.ts';

  /* Exercises: one list across gyms. An exercise's sheet holds its form demo, and per gym its machine setup and history. */
  const exercises = $derived([...new Set(stations().map(([, o]) => o.ex))]);
  const groups = $derived((Object.keys(MUSC) as MuscleGroup[]).filter((g) => exercises.some((ex) => EX[ex].g === g)));
  const muscle = $derived(groups.includes(ui.library.muscle as MuscleGroup) ? ui.library.muscle : '');
  const list = $derived.by(() => {
    const q = ui.library.query.toLowerCase().trim();
    return exercises.filter(
      (ex) =>
        (!muscle || EX[ex].g === muscle) &&
        [SHORT_NAMES[ex], EX[ex].n, EX[ex].m, MUSC[EX[ex].g]].join(' ').toLowerCase().includes(q),
    );
  });
  let matches: HTMLElement, resultCount: HTMLElement, queryField: HTMLInputElement;
</script>

<h1>{TABS.hist}</h1>
<div class="tools">
  <label class="search">
    <Icon name="search" /><input
      id="query"
      autocomplete="off"
      type="search"
      placeholder="Search exercises"
      aria-label="Find an exercise"
      value={ui.library.query}
      bind:this={queryField}
      oninput={(e) => {
        ui.library.query = e.currentTarget.value;
        animate(resultCount, [{color: '#85efd1'}, {color: 'var(--muted)'}], 320);
      }}
    />
  </label>
  <select
    id="muscleFilter"
    aria-label="Filter by muscle"
    value={muscle}
    onchange={(e) => {
      ui.library.muscle = e.currentTarget.value;
      tick().then(() => revealRows(matches));
    }}
  >
    <option value="">All muscles</option>
    {#each groups as g (g)}<option value={g}>{MUSC[g]}</option>{/each}
  </select>
</div>
<p id="resultCount" role="status" bind:this={resultCount}>{list.length} exercise{list.length === 1 ? '' : 's'}</p>
<div id="matches" class="surface" bind:this={matches} use:reveal>
  {#each list as ex (ex)}
    {@const e = EX[ex]}
    {@const h = exGyms(ex)[0]?.h || []}
    {@const last = h.at(-1)}
    {@const pts = sparkPts(h)}
    <button class="row" data-x={ex} onclick={() => openExerciseSheet(ex)}>
      <RepPreview key={ex} />
      <span class="name">
        {SHORT_NAMES[ex] || e.n}<small>
          {last
            ? last.sets.map((x) => fmtL(x.load) + ' lb × ' + x.reps).join(' / ') + ' · ' + shortDate(last.date)
            : e.m + ' · No sets yet'}
        </small>
      </span>
      {#if pts}<svg aria-label="Estimated strength" class="spark" viewBox="0 0 90 34">
          <polyline pathLength="1" points={pts} fill="none" stroke="currentColor" stroke-width="3" />
        </svg>{/if}
      <Icon name="right" size={17} />
    </button>
  {:else}
    <div class="empty">
      No matching exercises.<br /><button
        class="text"
        id="clearFilters"
        onclick={() => {
          ui.library.query = ui.library.muscle = '';
          tick().then(() => queryField.focus());
        }}
      >
        Clear search and filters
      </button>
    </div>
  {/each}
</div>
