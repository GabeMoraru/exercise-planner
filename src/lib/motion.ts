/* Motion primitives shared by components, actions and the 3D demos. Everything respects reduced motion. */
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const EASE = {
  out: 'cubic-bezier(.18,.8,.25,1)',
  move: 'cubic-bezier(.2,.9,.25,1)',
  spring: 'cubic-bezier(.2,1.5,.35,1)',
  reveal: 'cubic-bezier(.16,1,.3,1)',
} as const;

/** Plays a WAAPI animation unless the user prefers reduced motion. */
export function animate(
  element: Element | null | undefined,
  frames: Keyframe[],
  options: number | KeyframeAnimationOptions = 300,
): Animation | undefined {
  if (reducedMotion.matches || !element) return undefined;
  const timing = typeof options === 'number' ? {duration: options, easing: EASE.out} : {easing: EASE.out, ...options};
  return element.animate(frames, timing);
}
