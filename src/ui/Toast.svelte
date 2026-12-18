<script lang="ts">
  import {hideToast, toastState} from '../lib/feedback.svelte.ts';
  import {animate, EASE} from '../lib/motion.ts';

  let element: HTMLElement;
  let lastSerial = 0,
    lastShown = false;
  // a new message (or the same one again) while one shows pops in again
  $effect(() => {
    const {serial, shown} = toastState;
    if (serial !== lastSerial && shown && lastShown)
      animate(
        element,
        [
          {scale: 0.92, opacity: 0.6},
          {scale: 1, opacity: 1},
        ],
        {duration: 280, easing: EASE.spring},
      );
    lastSerial = serial;
    lastShown = shown;
  });
</script>

<div id="toast" role="status" class:on={toastState.shown} class:act={!!toastState.action} bind:this={element}>
  <span>{toastState.message}</span>{#if toastState.action}{@const action = toastState.action}<button
      id="toastAction"
      tabindex={toastState.shown ? 0 : -1}
      onclick={() => {
        hideToast();
        action.on_action();
      }}
    >
      {action.action_label}
    </button>{/if}
</div>
