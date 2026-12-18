<script lang="ts">
  import {closeSheet} from '../../app/sheet.svelte.ts';
  import {loggedSets} from '../../model/store.svelte.ts';
  import type {Session, SlotView} from '../../model/types.ts';
  import Icon from '../Icon.svelte';
  import ShortName from '../ShortName.svelte';

  // the session's screens, to jump to one
  let {
    session,
    pages,
    current,
    onjump,
  }: {session: Session; pages: SlotView[][]; current: number; onjump: (n: number) => void} = $props();
</script>

{#each pages as q, n (n)}
  <button
    class={['row', q.length > 1 && 'ssRow']}
    data-jump={n}
    aria-current={n === current}
    onclick={() => {
      closeSheet();
      onjump(n);
    }}
  >
    <span class="name">
      {#each q as x, m (x.i)}{#if m}<br /><i>+</i>{/if}<ShortName ex={x.ex} />{/each}{#if q.length > 1}<small>
          <em>Superset</em>no rest between
        </small>{/if}
    </span>
    <small>{q.reduce((t, x) => t + loggedSets(session, x.i), 0)}/{q.reduce((t, x) => t + x.sl.sets, 0)}</small>
    <Icon name="right" size={16} />
  </button>
{/each}
