<script lang="ts">
  import {closeSheet, sheet, type SheetContent} from '../app/sheet.svelte.ts';
  import {animate, reducedMotion} from '../lib/motion.ts';
  import Icon from './Icon.svelte';

  let dialog: HTMLDialogElement;
  let body = $state<HTMLElement>();
  const content = $derived(sheet.content);
  // a closed sheet's content (and any demo in it) goes once the close transition is over
  let shown = $state<SheetContent | null>(null);
  let unmountTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    if (sheet.open && content) {
      clearTimeout(unmountTimer);
      shown = content;
      if (!dialog.open) {
        dialog.style.transform = '';
        dialog.showModal();
      }
    } else if (!sheet.open && dialog.open) {
      close();
      unmountTimer = setTimeout(() => {
        if (!sheet.open) shown = null;
      }, 250);
    }
  });

  // the next content in an open sheet slides in; 'swap' redraws in place and keeps the scroll position
  let lastSerial = 0,
    wasOpen = false;
  $effect.pre(() => {
    const c = shown;
    if (!c || c.serial === lastSerial) return;
    const arriving = wasOpen && dialog.open,
      top = dialog.scrollTop;
    lastSerial = c.serial;
    queueMicrotask(() => {
      wasOpen = dialog.open;
      dialog.scrollTop = c.arrival === 'swap' ? top : 0;
      if (arriving && c.arrival !== 'swap')
        animate(body, [
          {opacity: 0.5, transform: `translateX(${c.arrival === 'back' ? -18 : 18}px)`},
          {opacity: 1, transform: 'none'},
        ]);
    });
  });

  // Sheets fade and drop away on close, also where the browser can't transition a closing dialog.
  function close(dragged = false) {
    if (!dragged) dialog.style.transform = '';
    if (!CSS.supports('overlay', 'auto') && !reducedMotion.matches) {
      const r = dialog.getBoundingClientRect(),
        ghost = dialog.cloneNode(true) as HTMLDialogElement;
      ghost.removeAttribute('id');
      ghost.setAttribute('open', '');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      const shade = document.createElement('div');
      shade.className = 'mShade';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      Object.assign(ghost.style, {
        position: 'fixed',
        left: r.left + 'px',
        top: r.top + 'px',
        width: r.width + 'px',
        height: r.height + 'px',
        margin: 0,
        zIndex: 20,
        animation: 'none',
      });
      document.body.append(shade, ghost);
      ghost.querySelectorAll('canvas').forEach((c, i) => {
        try {
          c.getContext('2d')?.drawImage(dialog.querySelectorAll('canvas')[i], 0, 0);
        } catch {
          // a WebGL or empty canvas just fades without its picture
        }
      });
      ghost.scrollTop = dialog.scrollTop;
      const timing = {duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' as const};
      shade.animate([{opacity: 1}, {opacity: 0}], timing);
      ghost.animate(
        [
          {opacity: 1, transform: 'none'},
          {opacity: 0, transform: 'translateY(36px)'},
        ],
        timing,
      ).onfinish = () => {
        ghost.remove();
        shade.remove();
      };
    }
    dialog.close();
    if (dragged)
      setTimeout(() => {
        if (!dialog.open) dialog.style.transform = '';
      }, 250);
  }

  // drag the header down to close
  let startY: number | null = null;
  function down(e: PointerEvent) {
    if (e.pointerType !== 'touch' || (e.target as Element).closest('button')) return;
    startY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (startY == null || reducedMotion.matches) return;
    dialog.style.transform = 'translateY(' + Math.max(0, e.clientY - startY) + 'px)';
  }
  function up(e: PointerEvent) {
    if (startY == null) return;
    const dy = e.clientY - startY;
    startY = null;
    if (dy > 74 && e.type === 'pointerup') {
      sheet.open = false;
      close(true);
      return;
    }
    dialog.style.transform = '';
    if (dy > 0) animate(dialog, [{transform: 'translateY(' + dy + 'px)'}, {transform: 'none'}]);
  }
</script>

<dialog
  id="panel"
  aria-labelledby="sheetTitle"
  bind:this={dialog}
  onclose={() => (sheet.open = false)}
  onclick={(e) => {
    if (e.target === dialog) closeSheet();
  }}
>
  {#if shown}
    {@const Body = shown.body}
    <div class="sheetBody" bind:this={body}>
      <!-- svelte-ignore a11y_no_static_element_interactions (dragging down is a touch shortcut; the close button is the accessible way) -->
      <div class="sheetHead" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
        <h2 id="sheetTitle">{shown.title}</h2>
        <button
          id="shClose"
          class="round"
          aria-label="Close"
          onclick={() => (shown?.onClose ? shown.onClose() : closeSheet())}
        >
          <Icon name="close" />
        </button>
      </div>
      {#key shown.arrival === 'swap' ? shown.body : shown.serial}
        <Body {...shown.props} />
      {/key}
    </div>
  {/if}
</dialog>
