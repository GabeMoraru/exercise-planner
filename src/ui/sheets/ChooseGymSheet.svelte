<script lang="ts">
  import {gymIcon, gymName, gyms, isVisit} from '../../model/store.svelte.ts';
  import Icon from '../Icon.svelte';

  let {current, early, pick, other}: {current: string; early: boolean; pick: (gym: string) => void; other: () => void} =
    $props();
</script>

<p class="note">{early ? 'Where are you training today?' : 'Today only. Later days follow your usual week.'}</p>
{#each gyms() as { id } (id)}
  <button class="row" data-gym={id} onclick={() => pick(id)}>
    <Icon name={gymIcon(id)} /><span class="name">{gymName(id)}</span>{#if current === id}<Icon name="check" />{/if}
  </button>
{/each}
<button class="row" data-gym="" onclick={other}>
  <Icon name="pin" /><span class="name">
    Other gym<small>One-off. Its sets stay separate.</small>
  </span>{#if isVisit(current)}<Icon name="check" />{/if}
</button>
