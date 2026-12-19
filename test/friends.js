// Friends. Run: node test/friends.js (needs Playwright + Chromium).
// Two accounts on one stand-in Firestore (test/support/firebase.js, which follows firestore.rules): Ana turns sharing on
// and invites, Bea opens the link and adds her, the board ranks them, Bea cheers Ana's workout and Ana hears about it,
// then removing and turning sharing off take everything down. Shared data never holds loads, reps or RIR.
import assert from 'node:assert/strict';
import open, {launch} from './support/app.js';
import fakeFirebase from './support/firebase.js';
import GYMS from './support/gyms.js';

const cfg = {
  days: [0, 1, 2, 3, 4, 5, 6].map((d) => ({g: 'home', s: [1, 2, 4, 5].includes(d) ? 'pref' : 'rest'})),
  gyms: GYMS,
  on: {},
  skip: {},
  keep: {},
  steps: {},
  gym: {},
  setup: {},
  eqv: 2,
};
const set = {load: 135, reps: 5, rir: 1, ts: 1};
const workout = {
  id: 's_2026-12-17_UA',
  tpl: 'UA',
  date: '2026-12-17',
  gym: 'home',
  log: {'UA:0': [set, set], 'UA:1': [set]},
  done: true,
  started: Date.parse('2026-12-17T09:00:00'),
  finished: Date.parse('2026-12-17T09:48:00'),
  blk: 'a1',
  micro: 1,
};
const docs = {
  'data/users/u1/cfg': {j: JSON.stringify(cfg)},
  ['data/users/u1/' + workout.id]: {j: JSON.stringify(workout)},
  'data/users/u2/cfg': {j: JSON.stringify(cfg)},
};

(async () => {
  const browser = await launch();
  try {
    const p = await browser.newPage({viewport: {width: 320, height: 568}, hasTouch: true});
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.text().startsWith('overflow') && console.log(m.text()));
    await p.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
    await p.addInitScript(fakeFirebase, {uid: 'u1', docs});
    const tap = (selector) => p.locator(selector).first().tap();
    const stored = () => p.evaluate(() => JSON.parse(sessionStorage.getItem('fbDocs')));
    const sheet = (title) =>
      p
        .waitForFunction((t) => document.querySelector('#sheetTitle')?.textContent === t, title, {timeout: 5000})
        .catch(async () => {
          const now = await p.evaluate(() => [
            document.querySelector('#sheetTitle')?.textContent,
            document.getElementById('toast')?.textContent,
          ]);
          throw new Error(`sheet "${title}" never showed: ${JSON.stringify(now)}`);
        });
    const fits = () =>
      p.evaluate(() => {
        const dialog = document.querySelector('dialog[open]');
        dialog
          .getAnimations({subtree: true})
          .forEach((a) => a.effect?.getComputedTiming().endTime !== Infinity && a.finish());
        // the cheer's burst flies past the edge on purpose (fading out)
        const over = [...dialog.querySelectorAll('*')].filter(
          (x) => !x.closest('.burst') && x.getBoundingClientRect().right > innerWidth + 0.5,
        );
        if (over.length)
          console.log(
            'overflow',
            over.map((x) => x.outerHTML.slice(0, 120) + ' ' + x.getBoundingClientRect().right),
          );
        return !over.length;
      });
    // another account on the same stand-in: the device copy belongs to the one signed in
    const become = async (uid, hash = '') => {
      await p.evaluate((uid) => sessionStorage.setItem('fbUser', uid), uid);
      // a new query, so a link that only adds a hash still loads the page again
      await p.goto(new URL(p.url()).origin + '/?as=' + uid + hash);
      await p.waitForFunction(() => window.T && !T.ui.booting);
      await p.waitForTimeout(400);
    };
    await open(p, {settleMs: 600});

    // signed in and never set up: Today invites to share; the ring didn't celebrate data arriving at launch
    assert.equal(await p.locator('#levelBtn.gained').count(), 0, 'no XP glow at launch');
    await p.waitForSelector('#shareOffer');

    // Ana: Progress → Friends, sharing starts off
    await tap('#levelBtn');
    await sheet('Progress');
    await tap('#friendsLink');
    await sheet('Friends');
    assert.equal(await p.locator('#shareToggle').getAttribute('aria-checked'), 'false');
    assert.equal(await p.locator('.board').count(), 0, 'nothing but the switch while not sharing');
    await tap('#shareToggle');
    await p.waitForSelector('#shareToggle[aria-checked=true]');
    await p.fill('#shareName', 'Ana');
    await p.locator('#shareName').press('Enter');
    await p.locator('#shareName').blur();
    await p.waitForTimeout(900);
    let shared = (await stored())['share/u1'];
    assert(shared, 'sharing publishes the profile');
    const profile = JSON.parse(shared.j);
    assert.equal(profile.name, 'Ana');
    assert.equal(profile.recent[0].label, 'Upper A');
    assert.equal(profile.recent[0].sets, 3);
    assert.equal(profile.recent[0].minutes, 48);
    assert.doesNotMatch(shared.j, /load|reps|rir|135/i, 'no loads, reps or RIR leave the device');
    assert.equal(await p.locator('.friendRow.me').count(), 1, 'the board has you');
    assert(await fits(), 'Friends fits 320 px');

    await tap('#invite');
    await p.waitForSelector('#myCode');
    const code = await p.locator('#myCode').innerText();
    assert.match(code, /^[A-Z2-9]{8}$/);

    // Bea opens the invite link: Add Ana, which turns her sharing on; both see each other
    await become('u2', '#add=' + code);
    await sheet('Add friend');
    assert.match(await p.locator('dialog .guideLead').innerText(), /Ana/);
    assert.equal(await p.locator('dialog .note').count(), 1, 'says it turns sharing on');
    await tap('#acceptInvite');
    await sheet('Friends');
    await p.waitForSelector('[data-friend=u1]');
    let all = await stored();
    assert(all['share/u1/friends/u2'] && all['share/u2/friends/u1'], 'a friend on both sides');
    assert(all['share/u2'], 'Bea shares too');
    assert.match(await p.locator('[data-friend=u1]').innerText(), /Ana[\s\S]*Level 1/);
    // a code that doesn't exist only says so
    await p.fill('#friendCode', 'ZZZZZZZZ');
    await tap('#addCode');
    await p.waitForFunction(() => /didn’t work/.test(document.getElementById('toast').textContent));
    // a sheet is a modal dialog in the top layer: the toast is a popover shown after it, so it draws above
    assert(
      await p.evaluate(() => document.getElementById('toast').matches(':popover-open.on')),
      'the toast shows above the open sheet',
    );
    // the same invite again (already friends) goes through without a fuss
    await p.fill('#friendCode', code.toLowerCase());
    await tap('#addCode');
    await sheet('Add friend');
    await tap('#acceptInvite');
    await sheet('Friends');
    await p.waitForSelector('[data-friend=u1]');

    // Bea cheers Ana's workout: the heart fills and stays
    await tap('[data-friend=u1]');
    await sheet('Ana');
    await tap(`[data-cheer="${workout.id}"]`);
    await p.waitForSelector(`[data-cheer="${workout.id}"][aria-pressed=true]`);
    assert((await stored())[`share/u1/cheers/u2_${workout.id}`], 'the cheer reaches Ana');
    assert(await fits(), 'a friend fits 320 px');

    // Ana hears about it once, and sees Bea on the board
    await become('u1');
    await p.waitForFunction(() => /cheered your Upper A/.test(document.getElementById('toast').textContent));
    assert.equal(await p.locator('#levelBtn .ringDot').count(), 1, 'a dot on the ring until the cheer is seen');
    await tap('#levelBtn');
    await sheet('Progress');
    await tap('#friendsLink');
    await sheet('Friends');
    await p.waitForSelector('[data-friend=u2]');
    assert.match(await p.locator('.cheerList').innerText(), /cheered your Upper A/);
    await p.waitForFunction(() => !document.querySelector('#levelBtn .ringDot'));

    // removing takes both sides away; sharing off takes the profile down
    await tap('[data-friend=u2]');
    await tap('#removeFriend');
    assert.match(await p.locator('#removeFriend').innerText(), /Tap again/);
    await tap('#removeFriend');
    await sheet('Friends');
    all = await stored();
    assert(!all['share/u1/friends/u2'] && !all['share/u2/friends/u1'], 'removed on both sides');
    assert.equal(await p.locator('[data-friend=u2]').count(), 0);
    await tap('#shareToggle');
    await p.waitForSelector('#shareToggle[aria-checked=false]');
    assert(!(await stored())['share/u1'], 'sharing off deletes the profile');
    assert(!(await stored())['invites/' + code], 'removing a friend deletes the invite they came in with');
    await sheet('Friends');
    await tap('#shClose');
    await p.waitForTimeout(400);
    assert.equal(await p.locator('#shareOffer').count(), 0, 'having opened Friends, Today stops inviting');

    // the removed friend's old code no longer brings them back
    await become('u2');
    await tap('#levelBtn');
    await sheet('Progress');
    await tap('#friendsLink');
    await sheet('Friends');
    await p.fill('#friendCode', code);
    await tap('#addCode');
    await p.waitForFunction(() => /didn’t work/.test(document.getElementById('toast').textContent));
    assert(!(await stored())['share/u1/friends/u2']);
    assert.deepEqual(errors, []);
    console.log('ok   friends');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error('FAIL ' + e.message);
  process.exit(1);
});
