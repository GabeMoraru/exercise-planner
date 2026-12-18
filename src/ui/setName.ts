import type {Slot} from '../model/types.ts';

/** "Set 2", or "Left"/"Right 2" when the slot alternates sides */
export const setName = (sl: Pick<Slot, 'sides' | 'sets'>, k: number) =>
  sl.sides ? (k % 2 ? 'Right' : 'Left') + (sl.sets > 2 ? ' ' + (1 + (k >> 1)) : '') : 'Set ' + (k + 1);
