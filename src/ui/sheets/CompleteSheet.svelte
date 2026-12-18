<script lang="ts">
  import type {Action} from 'svelte/action';
  import {closeSheet} from '../../app/sheet.svelte.ts';
  import {reducedMotion} from '../../lib/motion.ts';
  import {levelOf, levelStart, type SessionPoints} from '../../model/points.svelte.ts';
  import Icon from '../Icon.svelte';
  import XpBar from '../parts/XpBar.svelte';

  let {
    sets,
    gym,
    up,
    same,
    down,
    volume,
    minutes,
    next,
    earned,
    xpBefore,
  }: {
    sets: number;
    gym: string;
    up: number;
    same: number;
    down: number;
    volume: number;
    minutes: number | null;
    next: {name: string; day: string} | null;
    earned: SessionPoints | null;
    xpBefore: number;
  } = $props();
  // where the level bar starts and ends (0-1 of a level)
  const levelBefore = $derived(levelOf(xpBefore));
  const xpAfter = $derived(xpBefore + (earned?.total ?? 0));
  const levelAfter = $derived(levelOf(xpAfter));
  const share = (xp: number, level: number) => (xp - levelStart(level)) / (levelStart(level + 1) - levelStart(level));
  const compared = $derived(up + same + down);
  const plural = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');

  // a number counts up from 0 after the sheet has slid in (shown final at once with reduced motion)
  const countUp: Action<HTMLElement, number> = (element, target) => {
    if (reducedMotion.matches || !target) return;
    const startAt = performance.now() + 260,
      duration = 900;
    let frame = 0;
    const draw = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - startAt) / duration));
      element.textContent = Math.round(target * (1 - (1 - progress) ** 3)).toLocaleString();
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return {destroy: () => cancelAnimationFrame(frame)};
  };
</script>

<div class="celebrate" aria-hidden="true">
  <svg viewBox="0 0 96 96">
    <circle class="celebrateRing" cx="48" cy="48" r="44" pathLength="1" />
    <path class="celebrateCheck" d="M29 50l13 13 26-29" pathLength="1" />
  </svg>
</div>
<dl class="finishStats">
  <div style="--i:0">
    <dt>{sets === 1 ? 'Set' : 'Sets'}</dt>
    <dd use:countUp={sets}>{sets}</dd>
  </div>
  <div style="--i:1">
    <dt>Volume, lb</dt>
    <dd use:countUp={volume}>{volume.toLocaleString()}</dd>
  </div>
  <div style="--i:2" class={[up && 'won']}>
    <dt>Improved</dt>
    <dd use:countUp={up}>{up}</dd>
  </div>
</dl>
<p class="summary" style="--i:3">
  {[
    minutes && minutes + ' min',
    gym,
    compared && plural(same, 'set') + ' matched',
    compared && down && down + ' below last',
  ]
    .filter(Boolean)
    .join(' · ')}
</p>
{#if earned}
  <div class="xpGain" style="--i:4">
    <p class="xpHead">
      <b>+<span use:countUp={earned.total}>{earned.total}</span> XP</b>
      <span class={[levelAfter > levelBefore && 'levelUp']}>Level {levelAfter}</span>
    </p>
    <XpBar
      from={levelAfter > levelBefore ? share(xpBefore, levelBefore) : share(xpBefore, levelAfter)}
      to={share(xpAfter, levelAfter)}
      levelUp={levelAfter > levelBefore}
      delay={900}
    />
    <p class="xpLines">{earned.lines.map((line) => `${line.label} +${line.xp}`).join(' · ')}</p>
  </div>
{/if}
{#if next}
  <p class="nextUp" style="--i:5"><span>Next</span><b>{next.name} · {next.day}</b><Icon name="week" size={18} /></p>
{/if}
<button class="primary" id="done" onclick={closeSheet}>Done</button>
