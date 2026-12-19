<!-- The header's level: a ring that fills toward the next level. Opens Progress.
     New XP shows once no sheet covers the ring: it fills to the new mark and glows. -->
<script lang="ts">
  import {untrack} from 'svelte';
  import {sheet} from '../../app/sheet.svelte.ts';
  import {animate, EASE} from '../../lib/motion.ts';
  import {points} from '../../model/points.svelte.ts';
  import {pulse} from '../motion.ts';
  import {openProgress} from '../sheets/index.ts';
  import {unseenCheers} from '../../app/friends.svelte.ts';

  const progress = $derived(points());
  let shown = $state<{xp: number; level: number; filled: number} | null>(null);
  let gained = $state(false);
  let button: HTMLButtonElement;
  let fill: SVGCircleElement;
  $effect(() => {
    const {xp, level, from, to} = progress,
      was = untrack(() => shown);
    if (sheet.open && was) return;
    const grew = !!was && xp > was.xp,
      filled = (xp - from) / (to - from);
    shown = {xp, level, filled};
    if (!grew || !was) return;
    // a new level fills the ring all the way round, then starts the next one (never drains backwards)
    if (level > was.level)
      animate(
        fill,
        [
          {strokeDashoffset: 1 - was.filled},
          {strokeDashoffset: 0, offset: 0.45},
          {strokeDashoffset: 1, offset: 0.46},
          {strokeDashoffset: 1 - filled},
        ],
        {duration: 1200, easing: 'ease-in-out'},
      );
    gained = false;
    requestAnimationFrame(() => (gained = true));
    animate(button, [{transform: 'scale(1)'}, {transform: 'scale(1.14)'}, {transform: 'none'}], {
      duration: 520,
      delay: 380,
      easing: EASE.spring,
    });
  });
</script>

<button
  id="levelBtn"
  class={['round', gained && 'gained']}
  aria-label="Level {progress.level}: progress{unseenCheers() ? ', new cheers' : ''}"
  bind:this={button}
  onclick={() => openProgress()}
  onanimationend={() => (gained = false)}
>
  <svg class="levelRing" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="19" />
    <circle
      class="fill"
      bind:this={fill}
      cx="22"
      cy="22"
      r="19"
      pathLength="1"
      style:stroke-dashoffset={1 - (shown?.filled ?? 0)}
    />
  </svg>
  <b use:pulse={shown?.level}><small>Lv</small>{shown?.level ?? progress.level}</b>
  {#if unseenCheers()}<i class="ringDot" aria-hidden="true"></i>{/if}
</button>
