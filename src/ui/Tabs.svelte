<script lang="ts">
  import {goTo} from '../app/navigation.ts';
  import {TABS, ui, type Tab, type View} from '../app/ui.svelte.ts';
  import {animate} from '../lib/motion.ts';
  import Icon from './Icon.svelte';

  let {hidden, element = $bindable()}: {hidden: boolean; element?: HTMLElement} = $props();
  const buttons: Partial<Record<Tab, HTMLButtonElement>> = {};
  let previous: View = ui.view;
  // where the fill is on screen before the switch (mid-slide if interrupted), so the next slide starts there
  let fillLeft: number | undefined;
  $effect.pre(() => {
    if (ui.view !== previous)
      fillLeft = element?.querySelector('[aria-current=true] .tabFill')?.getBoundingClientRect().left;
  });
  // the current tab's fill slides over from the tab before
  $effect(() => {
    const view = ui.view,
      was = previous;
    previous = view;
    if (view === was || !(view in TABS) || !(was in TABS) || fillLeft === undefined) return;
    const fill = buttons[view as Tab]?.querySelector('.tabFill');
    if (fill)
      animate(
        fill,
        [{transform: `translateX(${fillLeft - fill.getBoundingClientRect().left}px)`}, {transform: 'none'}],
        360,
      );
  });
</script>

<nav id="tabs" aria-label="Planner" {hidden} bind:this={element}>
  {#each Object.entries(TABS) as [view, label] (view)}
    <button
      data-view={view}
      aria-current={ui.view === view}
      bind:this={buttons[view as Tab]}
      onclick={() => goTo(view as Tab)}
    >
      <i class="tabFill"></i><Icon name={view as Tab} size={22} />{label}
    </button>
  {/each}
</nav>
