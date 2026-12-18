<script lang="ts">
  import type {HistoryEntry} from '../../model/select.svelte.ts';
  import Icon from '../Icon.svelte';
  import HistTable from './HistTable.svelte';
  import Trend from './Trend.svelte';

  // an exercise card's history at one gym (newest first): the latest session, the rest folded away
  let {history}: {history: HistoryEntry[]} = $props();
</script>

<section class="histBox">
  <div class="hint">History</div>
  {#if history.length}
    <HistTable history={history.slice(0, 1)} />
    {#if history.length > 1}
      <details>
        <summary>{history.length - 1} more <Icon name="down" size={15} /></summary>
        <HistTable history={history.slice(1)} noHead />
        <Trend history={history.slice().reverse()} />
      </details>
    {/if}
  {:else}
    <p class="empty">Your first logged day will appear here.</p>
  {/if}
</section>
