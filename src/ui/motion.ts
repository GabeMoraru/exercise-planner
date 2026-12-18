/* Interaction motion as Svelte actions and transitions. Every one is a no-op with reduced motion. */
import {animate, EASE, reducedMotion} from '../lib/motion.ts';
import type {Action} from 'svelte/action';
import type {TransitionConfig} from 'svelte/transition';

const PRESSED = '[aria-pressed=true],[aria-current=true]';

/** A choice group (Lift/No lift, set tabs, RIR, A/B): when the pick changes, its fill slides over from the old one. */
export const pill: Action<HTMLElement> = (group) => {
  let current = group.querySelector<HTMLElement>(':scope>' + PRESSED);
  let running: Animation | undefined;
  const observer = new MutationObserver(() => {
    const next = group.querySelector<HTMLElement>(':scope>' + PRESSED);
    const previous = current;
    current = next;
    if (!next || !previous || next === previous || !previous.isConnected || reducedMotion.matches) return;
    running?.finish();
    const look = getComputedStyle(next);
    const ghost = document.createElement('i');
    ghost.className = 'pill';
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, {
      left: next.offsetLeft + 'px',
      top: next.offsetTop + 'px',
      width: next.offsetWidth + 'px',
      height: next.offsetHeight + 'px',
      backgroundColor: look.backgroundColor,
      backgroundImage: look.backgroundImage,
      borderRadius: look.borderRadius,
      boxShadow: look.boxShadow,
    });
    group.classList.add('pillMoving');
    next.classList.add('pillTarget');
    group.prepend(ghost);
    const dx = previous.offsetLeft - next.offsetLeft,
      dy = previous.offsetTop - next.offsetTop,
      sx = previous.offsetWidth / next.offsetWidth,
      sy = previous.offsetHeight / next.offsetHeight;
    const slide = ghost.animate(
      [
        {transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, transformOrigin: '0 0'},
        {transform: 'none', transformOrigin: '0 0'},
      ],
      {duration: 320, easing: EASE.move},
    );
    running = slide;
    const end = () => {
      ghost.remove();
      next.classList.remove('pillTarget');
      if (running === slide) group.classList.remove('pillMoving');
    };
    slide.onfinish = slide.oncancel = end;
  });
  observer.observe(group, {subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current']});
  return {destroy: () => observer.disconnect()};
};

/** Ticks the element in when `value` changes (a new count, a different gym, a calendar day's new state). */
export const pulse: Action<HTMLElement, unknown> = (element, value) => {
  let last = value;
  return {
    update(next) {
      if (next === last) return;
      last = next;
      animate(
        element,
        [
          {opacity: 0.4, transform: 'scale(.94)'},
          {opacity: 1, transform: 'none'},
        ],
        {
          duration: 300,
          easing: EASE.spring,
        },
      );
    },
  };
};

/** Rows of a list rise in one after another. */
export function revealRows(root: Element | null | undefined) {
  if (!root || reducedMotion.matches) return;
  [...root.children].slice(0, 9).forEach((row, i) =>
    row.animate(
      [
        {opacity: 0.45, transform: 'translateY(9px)'},
        {opacity: 1, transform: 'none'},
      ],
      {duration: 255, delay: i * 22, easing: EASE.reveal, fill: 'backwards'},
    ),
  );
}
export const reveal: Action<HTMLElement> = (root) => {
  revealRows(root);
};

/** A new element grows in. */
export function grow(_node: Element, {delay = 0}: {delay?: number} = {}): TransitionConfig {
  if (reducedMotion.matches) return {duration: 0};
  return {
    delay,
    duration: 280,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    css: (t) => `opacity:${t};transform:translateY(${(1 - t) * -6}px) scale(${0.97 + 0.03 * t})`,
  };
}

/** Press feedback for every button, also for keyboard activation and taps too quick to paint :active. */
export function installPressFeedback() {
  document.addEventListener(
    'click',
    (event) => {
      const b = (event.target as Element | null)?.closest?.('button');
      // tabs pop their icon in CSS when they become current
      if (!b || b.disabled || b.closest('#tabs')) return;
      const target = b.querySelector('svg:not(.contours)') || b;
      animate(target, [{scale: target === b ? '.96' : '.82'}, {scale: '1'}], 210);
    },
    true,
  );
  // iOS Safari only shows :active press styles once a touch listener exists.
  document.addEventListener('touchstart', () => {}, {passive: true});
}
