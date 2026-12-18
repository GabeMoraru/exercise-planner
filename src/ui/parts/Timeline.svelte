<script lang="ts">
  import {shortDate} from '../../lib/dates.ts';
  import {MUSC} from '../../model/data.ts';
  import {curBlock, microNo, type TimelineEntry} from '../../model/plan.svelte.ts';
  import type {DateKey, MuscleGroup} from '../../model/types.ts';

  // the current and upcoming blocks, each followed by its dead week
  let {entries}: {entries: TimelineEntry[]} = $props();
  const current = $derived(curBlock().id);
  const micro = $derived(microNo());
  const range = (a?: DateKey, z?: DateKey) => (a && z ? shortDate(a) + ' – ' + shortDate(z) : '');
  const focusName = (f: MuscleGroup[] = []) => {
    const n = f.map((g) => MUSC[g]);
    return (n.length > 1 ? n.slice(0, -1).join(', ') + ' & ' + n.at(-1) : n[0]) + ' Focus';
  };
</script>

<div class="surface timeline">
  {#each entries as { b, a, z, dead } (b.id)}
    {@const isCurrent = b.id === current}
    <div class={['row tl', isCurrent && 'current']} data-blk={b.id}>
      <i class="dot"></i><span class="name">
        {b.name} · {b.gen ? focusName(b.f1) : 'Overall'}<small>{range(a, z)}</small>{#if isCurrent}<span class="bar">
            <i style="width:{Math.round(((micro - b.startMicro + 0.5) / (b.len - b.startMicro + 1)) * 100)}%"></i>
          </span>{/if}
      </span>{#if isCurrent}<small>Week {micro} of {b.len}</small>{/if}
    </div>
    {#if dead}
      <div class="row tl dead" data-dead={b.id}>
        <i class="dot"></i><span class="name">Dead week<small>{range(dead[0], dead[1])} · no training</small></span>
      </div>
    {/if}
  {/each}
</div>
