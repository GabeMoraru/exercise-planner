<!-- The header's level: a ring that fills toward the next level. Opens Progress.
     New XP shows once no sheet covers the ring: it fills to the new mark and glows. -->
<script lang="ts">
  import {untrack} from 'svelte';
  import {sheet} from '../../app/sheet.svelte.ts';
  import {animate, EASE} from '../../lib/motion.ts';
  import {points} from '../../model/points.svelte.ts';
  import {pulse} from '../motion.ts';
  import {openProgress} from '../sheets/index.ts';

  const progress = $derived(points());
  let shown = $state<{xp: number; level: number; filled: number} | null>(null);
  let gained = $state(false);
  let button: HTMLButtonElement;
  $effect(() => {
    const {xp, level, from, to} = progress,
      was = untrack(() => shown);
    if (sheet.open && was) return;
    const grew = !!was && xp > was.xp;
    shown = {xp, level, filled: (xp - from) / (to - from)};
    if (!grew) return;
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
  aria-label="Level {progress.level}: progress"
  bind:this={button}
  onclick={() => openProgress()}
  onanimationend={() => (gained = false)}
>
  <svg class="levelRing" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="19" />
    <circle class="fill" cx="22" cy="22" r="19" pathLength="1" style:stroke-dashoffset={1 - (shown?.filled ?? 0)} />
  </svg>
  <b use:pulse={shown?.level}>{shown?.level ?? progress.level}</b>
</button>
