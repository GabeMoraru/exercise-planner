<script lang="ts">
  import {goTo} from './app/navigation.ts';
  import {TABS, ui, type View} from './app/ui.svelte.ts';
  import {animate} from './lib/motion.ts';
  import {store} from './model/store.svelte.ts';
  import {account} from './services/cloud.svelte.ts';
  import SheetHost from './ui/SheetHost.svelte';
  import Tabs from './ui/Tabs.svelte';
  import Toast from './ui/Toast.svelte';
  import Library from './ui/screens/Library.svelte';
  import Schedule from './ui/screens/Schedule.svelte';
  import Session from './ui/screens/Session.svelte';
  import Setup from './ui/screens/Setup.svelte';
  import SignIn from './ui/screens/SignIn.svelte';
  import Today from './ui/screens/Today.svelte';
  import Welcome from './ui/screens/Welcome.svelte';

  let main: HTMLElement;
  let tabBar = $state<HTMLElement>();
  const screen = $derived(account.signedOut ? 'signin' : !store.cfg.gyms ? 'welcome' : ui.view);
  const headerHidden = $derived(screen === 'sess' || screen === 'signin' || screen === 'welcome');
  const tabsHidden = $derived(!!store.cfg.onboarding);

  // entrance animations (charts, meters, the dumbbell) play when a screen opens, not on every redraw
  let entering = $state(true);
  let enterTimer: ReturnType<typeof setTimeout>;
  $effect.pre(() => {
    void screen;
    entering = true;
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => (entering = false), 1200);
  });
  const screenClass = $derived(
    screen === 'signin' ? 'welcome signin' : screen === 'welcome' ? 'welcome' : screen === 'sess' ? 'session' : screen,
  );

  // a new screen slides in from the side of its tab
  let previous: View = ui.view;
  $effect(() => {
    const view = ui.view,
      was = previous;
    previous = view;
    if (view === was) return;
    main.focus({preventScroll: true});
    const order = Object.keys(TABS),
      direction = Math.sign(order.indexOf(view) - order.indexOf(was));
    animate(main, [
      {opacity: 0.5, transform: 'translateY(9px)', clipPath: direction > 0 ? 'inset(0 5% 0 0)' : 'inset(0 0 0 5%)'},
      {opacity: 1, transform: 'none', clipPath: 'inset(0)'},
    ]);
  });

  // the bottom tab bar docks in when leaving a session or finishing onboarding
  let barShown = !headerHidden && !tabsHidden;
  $effect(() => {
    const shown = !headerHidden && !tabsHidden;
    if (shown && !barShown && tabBar && getComputedStyle(tabBar).position === 'fixed')
      animate(tabBar, [{transform: 'translateY(100%)'}, {transform: 'none'}], 340);
    barShown = shown;
  });
</script>

<a href="#v" class="skip">Skip to workout</a>
<header id="header" hidden={headerHidden}>
  <button class="brand" data-view="today" aria-label="Forma home" onclick={() => goTo('today')}
    ><svg viewBox="0 0 38 32" aria-hidden="true"
      ><path fill="#c3b3ff" d="M0 29 12 4Q13 2 15 2H22L9 29Z" /><path
        fill="#a68bff"
        d="M13 29 25 4Q26 2 28 2H35L22 29Z"
      /><path fill="#8061ed" d="M26 29 32 16H38L32 29Z" /></svg
    >Forma</button
  >
  <Tabs hidden={tabsHidden} bind:element={tabBar} />
</header>
<main id="v" tabindex="-1" class={[screenClass, entering && 'enter']} bind:this={main}>
  {#if screen === 'signin'}
    <SignIn />
  {:else if screen === 'welcome'}
    <Welcome />
  {:else if screen === 'sess'}
    <Session />
  {:else if screen === 'week'}
    <Schedule />
  {:else if screen === 'hist'}
    <Library />
  {:else if screen === 'setup'}
    <Setup />
  {:else}
    <Today />
  {/if}
</main>
<Toast />
<SheetHost />
