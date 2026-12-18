// Run with Playwright. Every tap that redraws a view animates something, and reduced motion animates nothing.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import open from './support/app.js';
import fakeFirebase from './support/firebase.js';
const shots = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch();
  try {
    // both passes at once: separate pages, and the waits below are most of each pass
    await Promise.all(
      ['no-preference', 'reduce'].map(async (reducedMotion) => {
        const p = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion});
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        // signed in, every save echoes back as a snapshot, like the live app's database
        await p.addInitScript(fakeFirebase, {uid: 'u1'});
        await open(p);
        const tap = (s) => p.locator(s).first().tap();
        await tap('#go');
        await tap('[data-gid]');
        await tap('#gymForm .primary');
        await tap('#setupDone');
        // count WAAPI animations started by a tap (CSS ones excluded)
        const moving = async (selector, name, within = 'body') => {
          await p.evaluate(() => (window.__a = new Set(document.getAnimations())));
          await tap(selector);
          // count only animations still attached after the save has synced back
          await p.waitForTimeout(40);
          const n = await p.evaluate(
            (within) =>
              document
                .getAnimations()
                .filter(
                  (a) =>
                    !window.__a.has(a) &&
                    !(a instanceof CSSTransition) &&
                    document.querySelector(within).contains(a.effect.target) &&
                    a.playState === 'running',
                ).length,
            within,
          );
          if (shots) {
            await p.waitForTimeout(90);
            await p.screenshot({path: shots + '/' + name + '.png'});
          }
          await p.waitForTimeout(450);
          return n;
        };
        const day = await p.evaluate(() => T.dow(T.today())),
          other = (day + 1) % 7;
        // today must be a Lift day so Today has a session (#place, #start) whatever day the test runs
        if ((await p.locator(`[data-wd="${day}"][data-mode=pref]`).getAttribute('aria-pressed')) !== 'true') {
          await tap(`[data-wd="${day}"][data-mode=pref]`);
          await p.waitForTimeout(500);
        }
        const lift = await p.locator(`[data-wd="${other}"][data-mode=pref]`).getAttribute('aria-pressed');
        const mode = lift === 'true' ? 'rest' : 'pref';
        const pill = async () => {
          await tap(`[data-wd="${other}"][aria-pressed=false]`);
          await p.waitForTimeout(60);
          const n = await p.locator('.pill').count();
          await p.waitForTimeout(450);
          return n;
        };
        const ghosts = await pill();
        reducedMotion === 'reduce'
          ? assert.equal(ghosts, 0)
          : assert(ghosts > 0, 'Lift/No lift pill is cut off once the save syncs');
        await pill();
        const results = {
          usualWeek: await moving(`[data-wd="${other}"][data-mode=${mode}]`, 'usual-week'),
          usualBack: await moving(`[data-wd="${other}"][data-mode=${mode === 'rest' ? 'pref' : 'rest'}]`, 'usual-back'),
          calendar: await moving('.cd[data-day]:not([disabled]):not(.now)', 'calendar'),
        };
        // a sheet that redraws the page behind it: pick a second gym for today
        await tap('#gd');
        await p.waitForTimeout(500);
        await tap('#addGym');
        await p.waitForTimeout(400);
        await tap('#gymForm .primary');
        await p.waitForTimeout(500);
        await tap('[data-view=today]');
        await p.waitForTimeout(500);
        // past the Today entrance, so only the redraw itself can animate
        await tap('#place');
        await p.waitForTimeout(1300);
        results.gymPick = await moving('#panel .sheetBody>[data-gym]:nth-of-type(2)', 'gym-pick', 'main');
        await tap('#start');
        await p.waitForTimeout(500);
        results.rir = await moving('[data-rir]', 'rir');
        await p.fill('#L', '20');
        await p.fill('#R', '5');
        // quick re-taps: every slide finishes cleanly and the pick keeps its fill
        for (const n of [0, 3, 1]) await p.locator('[data-rir]').nth(n).tap();
        await p.waitForTimeout(500);
        if (reducedMotion !== 'reduce') {
          assert.equal(
            await p.locator('[data-rir][style*=background]').count(),
            0,
            'RIR buttons keep inline styles after quick re-taps',
          );
          assert.notEqual(
            await p.locator('[data-rir][aria-pressed=true]').evaluate((b) => getComputedStyle(b).backgroundColor),
            'rgba(0, 0, 0, 0)',
            'RIR pick lost its fill',
          );
        }
        results.log = await moving('#log', 'log');
        results.next = await moving('#next', 'next');
        for (const [k, n] of Object.entries(results))
          reducedMotion === 'reduce'
            ? assert.equal(n, 0, k + ' moves with reduced motion')
            : assert(n > 0, k + ' has no animation');
        assert.deepEqual(errors, []);
        await p.close();
        console.log('Passed motion (' + reducedMotion + '): ' + JSON.stringify(results));
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
