/* Toasts and haptics: short feedback any layer can give. The Toast component shows `toastState`. */
export const toastState = $state({message: '', shown: false, serial: 0});
let hideTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string) {
  toastState.message = message;
  toastState.shown = true;
  // a new message while one shows pops in again
  toastState.serial++;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => (toastState.shown = false), 2200);
}
export function hideToast() {
  clearTimeout(hideTimer);
  toastState.shown = false;
}

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // vibration is optional
  }
}
