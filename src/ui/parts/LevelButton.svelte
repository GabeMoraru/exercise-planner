<!-- The header's level: a ring that fills toward the next level. Opens Progress. -->
<script lang="ts">
  import {points} from '../../model/points.svelte.ts';
  import {pulse} from '../motion.ts';
  import {openProgress} from '../sheets/index.ts';

  const progress = $derived(points());
  const filled = $derived((progress.xp - progress.from) / (progress.to - progress.from));
</script>

<button id="levelBtn" class="round" aria-label="Level {progress.level}: progress" onclick={() => openProgress()}>
  <svg class="levelRing" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="19" />
    <circle class="fill" cx="22" cy="22" r="19" pathLength="1" style:stroke-dashoffset={1 - filled} />
  </svg>
  <b use:pulse={progress.level}>{progress.level}</b>
</button>
