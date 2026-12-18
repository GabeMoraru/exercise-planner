<script lang="ts">
  import {ICONS, type IconName} from './icons.ts';

  let {name, size = 20}: {name: IconName; size?: number} = $props();
</script>

<svg
  aria-hidden="true"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={name === 'play' ? 'currentColor' : 'none'}
  stroke="currentColor"
  stroke-width="1.85"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d={ICONS[name]} />
</svg>
