<script lang="ts">
  import {closeSheet} from '../../app/sheet.svelte.ts';
  import Icon from '../Icon.svelte';

  let {sets, gym, up, same, down}: {sets: number; gym: string; up: number; same: number; down: number} = $props();
</script>

<div class="celebrate"><Icon name="check" size={42} /></div>
<p class="summary">{sets} sets · {gym}</p>
{#if up + same + down}<p class="summary">{up} improved · {same} matched · {down} below last</p>{/if}
<button class="primary" id="done" onclick={closeSheet}>Done</button>
