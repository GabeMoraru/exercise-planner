<script lang="ts">
  import Icon from '../Icon.svelte';

  // first-run progress: which of the two setup screens this is
  let {current}: {current: 1 | 2} = $props();
</script>

<ol class="obSteps" aria-label="Setup steps">
  {#each ['Gym', 'Schedule'] as label, i (label)}
    <li class={[i + 1 < current && 'done']} aria-current={i + 1 === current ? 'step' : undefined}>
      <b>
        {#if i + 1 < current}<Icon name="check" size={13} />{:else}{i + 1}{/if}
      </b>{label}
    </li>
  {/each}
</ol>
