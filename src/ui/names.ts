import {EX} from '../model/data.ts';

// Short labels for scanning. Keep exact equipment and technique in the logger.
export const SHORT_NAMES: Record<string, string> = {
  rowH: 'Chest-supported T-bar row',
  rowW: 'Chest-supported row',
  kelsoW: 'Kelso shrug',
  latC: 'Single-arm cable lateral raise',
  pushdown: 'Single-arm cable pushdown',
  ohext: 'Cable overhead extension',
  dbcurl: 'Alternating DB curl',
  preacher: 'Machine preacher curl',
  pulldown: 'Wide-grip lat pulldown',
  revcurl: 'EZ-bar reverse curl',
  pecfly: 'Pec fly machine',
  toepress: 'Single-leg toe press',
  curlS: 'Seated leg curl',
  neck: 'Lying neck curl',
};
/** an exercise's short label */
export const shortName = (ex: string) => SHORT_NAMES[ex] || EX[ex].n;
/** splits a label so hyphenated words ("T-bar") never break across lines */
export const nameParts = (label: string) => label.split(/(\S+-\S+)/).map((text, i) => ({text, nowrap: i % 2 === 1}));
