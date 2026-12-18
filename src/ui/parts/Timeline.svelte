<script lang="ts">
  import {today} from '../../lib/clock.svelte.ts';
  import {add, pd, shortDate} from '../../lib/dates.ts';
  import {MUSC} from '../../model/data.ts';
  import {curBlock, microNo, type TimelineEntry} from '../../model/plan.svelte.ts';
  import type {DateKey, MuscleGroup} from '../../model/types.ts';

  // the current and upcoming blocks, each followed by its dead week
  let {entries}: {entries: TimelineEntry[]} = $props();
  const current = $derived(curBlock().id);
  const micro = $derived(microNo());
  // the Gantt bar: every block and off week placed by date, today marked
  const dayNo = (d: DateKey) => Math.round(pd(d).getTime() / 864e5);
  const span = $derived.by(() => {
    const first = entries[0]?.a,
      lastEntry = entries.at(-1);
    const last = lastEntry?.dead?.[1] || lastEntry?.z;
    return first && last ? {start: dayNo(first), days: dayNo(last) - dayNo(first) + 1} : null;
  });
  const percentAt = (d: DateKey) => (span ? ((dayNo(d) - span.start) / span.days) * 100 : 0);
  const place = (a: DateKey, z: DateKey) => `left:${percentAt(a)}%;width:${percentAt(add(z, 1)) - percentAt(a)}%`;
  const todayAt = $derived(span ? Math.min(1, Math.max(0, (dayNo(today()) - span.start + 0.5) / span.days)) * 100 : 0);
  const range = (a?: DateKey, z?: DateKey) => (a && z ? shortDate(a) + ' – ' + shortDate(z) : '');
  const focusName = (f: MuscleGroup[] = []) => {
    const n = f.map((g) => MUSC[g]);
    return (n.length > 1 ? n.slice(0, -1).join(', ') + ' & ' + n.at(-1) : n[0]) + ' Focus';
  };
</script>

<div class="surface timeline">
  {#if span}
    <div class="gantt" aria-hidden="true">
      <div class="ganttBar">
        {#each entries as { b, a, z, dead } (b.id)}
          {#if a && z}<i class={['seg', b.id === current && 'current']} style={place(a, z)}></i>{/if}
          {#if dead}<i class="seg off" style={place(dead[0], dead[1])}></i>{/if}
        {/each}
        <span class="here" style="left:{todayAt}%"></span>
      </div>
      <div class="ganttNames">
        {#each entries as { b, a } (b.id)}
          {#if a}<small class={[b.id === current && 'current']} style="left:{percentAt(a)}%">
              {b.name.replace('Mesocycle', 'Meso')}
            </small>{/if}
        {/each}
      </div>
    </div>
  {/if}
  {#each entries as { b, a, z, dead } (b.id)}
    {@const isCurrent = b.id === current}
    <div class={['row tl', isCurrent && 'current']} data-blk={b.id}>
      <i class="dot"></i><span class="name">
        {b.name} · {b.gen ? focusName(b.f1) : 'Overall'}<small>
          {range(a, z)}{#if isCurrent}<span>·</span>Week {micro} of {b.len}{/if}
        </small>
      </span>
    </div>
    {#if dead}
      <div class="row tl dead" data-dead={b.id}>
        <i class="dot"></i><span class="name">Off week<small>{range(dead[0], dead[1])} · no training</small></span>
      </div>
    {/if}
  {/each}
</div>
