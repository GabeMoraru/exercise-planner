<!-- An exercise's Setup and Do cues, as shown under its form demo. -->
<script lang="ts">
  import {HOW} from '../../model/how.ts';

  let {ex}: {ex: string} = $props();
  const how = $derived(HOW[ex]);
</script>

{#if how?.s.length}
  <h3 class="cueHead">Setup</h3>
  <ul class="cues">
    {#each how.s as cue, i (i)}<li>{cue}</li>{/each}
  </ul>
{/if}
{#if how?.d.length}
  <h3 class="cueHead">Do</h3>
  <ul class="cues">
    {#each how.d as cue, i (i)}<li>{cue}</li>{/each}
  </ul>
{/if}
