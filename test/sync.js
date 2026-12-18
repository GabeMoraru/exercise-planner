// Sync regression tests. Run: node test/sync.js (needs Playwright + Chromium).
// Every save comes back as a Firestore snapshot. Open views must keep working after that echo.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import open from './support/app.js';
import fakeFirebase from './support/firebase.js';
import GYMS from './support/gyms.js';
const cfg = {
  days: [0, 1, 2, 3, 4, 5, 6].map((d) => ({g: 'home', s: [1, 2, 4, 6].includes(d) ? 'pref' : 'rest'})),
  gyms: GYMS,
  legacy: 1,
  on: {},
  skip: {},
  keep: {},
  steps: {},
  gym: {},
  setup: {},
  eqv: 2,
};
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({viewport: {width: 390, height: 844}});
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-17T09:00:00'));
  await p.addInitScript(fakeFirebase, {uid: 'u1', docs: {'data/users/u1/cfg': {j: JSON.stringify(cfg)}}});
  await open(p, 400);
  await p.evaluate(() => T.goTo('week'));
  await p.waitForTimeout(300);
  const pick = async (mode) => {
    await p.locator(`[data-wd="1"][data-mode="${mode}"]`).click();
    await p.waitForTimeout(400);
  };
  const monday = () =>
    p.evaluate(() => [T.store.cfg.days[1].s, document.querySelector('[data-wd="1"][aria-pressed=true]').dataset.mode]);
  for (const mode of ['rest', 'pref', 'rest', 'pref']) {
    await pick(mode);
    assert.deepEqual(await monday(), [mode, mode], `Monday ${mode} after the save echoed back`);
  }
  assert.deepEqual(errors, []);
  console.log('ok   Usual week toggles keep working after each save echoes back');
  await b.close();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
