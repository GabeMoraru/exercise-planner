<script lang="ts">
  import {toastState} from '../lib/feedback.svelte.ts';
  import {animate} from '../lib/motion.ts';

  let element: HTMLElement;
  let lastSerial = 0,
    lastMessage = '';
  // a new message while one shows pops in again
  $effect(() => {
    const {serial, message, shown} = toastState;
    if (serial !== lastSerial && shown && lastMessage && message !== lastMessage)
      animate(
        element,
        [
          {scale: 0.9, opacity: 0.5},
          {scale: 1, opacity: 1},
        ],
        260,
      );
    lastSerial = serial;
    lastMessage = shown ? message : '';
  });
</script>

<div id="toast" role="status" class:on={toastState.shown} bind:this={element}>{toastState.message}</div>
