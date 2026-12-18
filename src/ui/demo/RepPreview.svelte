<!-- An exercise thumbnail that loops its rep while on screen (repPreview in form.ts). -->
<script lang="ts">
  import {repPreview} from './form.ts';

  let {
    key,
    live = false,
    width = 168,
    height = 150,
    plain = false,
  }: {key: string; live?: boolean; width?: number; height?: number; plain?: boolean} = $props();
</script>

<canvas
  class={plain ? undefined : 'repPreview'}
  {width}
  {height}
  data-rep={key}
  data-live={live || undefined}
  aria-hidden="true"
  use:repPreview={key}
></canvas>
