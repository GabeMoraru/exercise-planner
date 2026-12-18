import {openSheet} from '../../app/sheet.svelte.ts';
import {gymById} from '../../model/store.svelte.ts';
import GymSheet from './GymSheet.svelte';

/** a gym's name, icon, heaviest dumbbell and equipment; no id adds a new gym */
export function openGymSheet(id?: string) {
  openSheet(gymById(id) ? 'Edit gym' : 'New gym', GymSheet, {id});
}
