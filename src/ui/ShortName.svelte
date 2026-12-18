<script lang="ts">
  import {nameParts, shortName} from './names.ts';

  // hyphenated words never split across lines ("T-bar" stays whole)
  let {ex}: {ex: string} = $props();
</script>

{#each nameParts(shortName(ex)) as part, i (i)}{#if part.nowrap}<span class="nw">
      {part.text}
    </span>{:else}{part.text}{/if}{/each}
