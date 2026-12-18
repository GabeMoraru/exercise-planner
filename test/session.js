// Run with Playwright. The workout loop: rest timer after a logged set, undo of a logged set, undo of skipping today,
// controls clear of overlays on small phones, one navigation per finish.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import open from './support/app.js';

(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true});
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.clock.install();
    await open(p);
    const tap = (selector) => p.locator(selector).first().tap();
    const text = (selector) => p.locator(selector).first().innerText();
    // a new user: one gym, today a Lift day
    await tap('#go');
    await tap('[data-gid]');
    await tap('#gymForm .primary');
    await tap('#setupDone');
    const day = await p.evaluate(() => T.dow(T.today()));
    if ((await p.locator(`[data-wd="${day}"][data-mode=pref]`).getAttribute('aria-pressed')) !== 'true')
      await tap(`[data-wd="${day}"][data-mode=pref]`);
    await tap('#viewPlan');
    await tap('[data-view=today]');

    // skipping today says where the workout went and can be undone
    await tap('#skipT');
    assert.match(await text('#toast'), /moved to \w{3} \d+/, 'skip toast names the new day');
    assert.equal(await p.evaluate(() => T.store.cfg.skip[T.today()]), 1);
    await tap('#toastAction');
    assert.equal(await p.evaluate(() => T.store.cfg.skip[T.today()]), undefined, 'undo brings today back');

    await tap('#start');
    const logSet = async () => {
      await p.fill('#L', '20');
      await p.fill('#R', '5');
      await tap('[data-rir="1"]');
      await tap('#log');
    };
    const logged = () =>
      p.evaluate(() => Object.values(T.store.sess).flatMap((s) => Object.values(s.log).flat().filter(Boolean)).length);
    const seconds = async () => {
      const [m, s] = (await text('#rest .restText b')).split(':').map(Number);
      return m * 60 + s;
    };

    // log a set: a rest countdown with the receipt and Undo; the toast only says so (no button over the controls)
    // on a small phone, logging moves to the next screen and brings the rest bar into view, not the top of the page
    await p.setViewportSize({width: 320, height: 568});
    await logSet();
    await p.waitForTimeout(700);
    assert(
      await p.evaluate(() => document.getElementById('restUndo').getBoundingClientRect().bottom <= innerHeight),
      'the rest bar and its Undo are in view after moving on',
    );
    assert.equal(await logged(), 1);
    assert.match(await text('#rest .restText b'), /^\d+:\d\d$/, 'rest countdown shows');
    assert.match(await text('#rest small'), /20 × 5 · RIR 1/, 'receipt of the logged set');
    assert.match(await text('#toast'), /logged/);
    assert.equal(await p.locator('#toast.act').count(), 0, 'no toast action while the rest bar shows');
    const before = await seconds();
    await tap('#restAdd');
    assert((await seconds()) >= before + 29, '+30s adds time');

    // on a small phone every rest and logger control is reachable (nothing covers its centre)
    for (const [width, height] of [
      [320, 568],
      [320, 640],
      [375, 667],
    ]) {
      await p.setViewportSize({width, height});
      await p.locator('#restUndo').scrollIntoViewIfNeeded();
      await p.waitForTimeout(300);
      const covered = await p.evaluate(() =>
        [...document.querySelectorAll('#rest button, .logger button, .logger input')].flatMap((control) => {
          const box = control.getBoundingClientRect();
          if (!box.width || box.bottom < 0 || box.top > innerHeight) return [];
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return control.contains(hit)
            ? []
            : [`${control.id || control.textContent.trim()} under ${hit?.id || hit?.className}`];
        }),
      );
      assert.deepEqual(covered, [], `controls covered at ${width}×${height}`);
    }
    await p.setViewportSize({width: 390, height: 844});

    // undo removes the set and the rest, returns to it and puts its numbers back
    await tap('#restUndo');
    await p.waitForTimeout(400);
    assert.equal(await logged(), 0, 'undo removes the set');
    assert.equal(await p.locator('#rest').count(), 0, 'undo ends the rest');
    assert.equal(await p.inputValue('#L'), '20', 'undo restores the weight');
    assert.equal(await p.inputValue('#R'), '5', 'undo restores the reps');
    assert.equal(await p.locator('[data-rir="1"][aria-pressed=true]').count(), 1, 'undo restores reps in reserve');

    // adjusting the next set during rest keeps the countdown; Skip ends it
    await logSet();
    await p.locator('#L').focus();
    await tap('.step [data-add="1"]');
    await p.waitForTimeout(300);
    assert.equal(await p.locator('#rest').count(), 1, 'editing the next set keeps the rest');
    await tap('#restSkip');
    await p.waitForTimeout(400);
    assert.equal(await p.locator('#rest').count(), 0, 'Skip ends the rest');

    // a superset's A goes straight to B (no timer), then B rests and the rest runs out
    await logSet();
    assert.match(await text('#rest .restText b'), /^Go: /, 'after A: go to B');
    await logSet();
    const rest = await seconds();
    await p.clock.fastForward((rest + 1) * 1000);
    await p.waitForTimeout(100);
    assert.equal(await p.locator('#rest.done').count(), 1, 'rest finishes');
    assert.equal(await text('#toast'), 'Rest done');

    // finishing plays its haptic once: the Session screen's own "done: go to Today" is the same navigation
    await p.evaluate(() => {
      window.vibrations = [];
      navigator.vibrate = (pattern) => window.vibrations.push(pattern);
    });
    await tap('#finish');
    await tap('#confirmFinish');
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => T.ui.view), 'today');
    assert.deepEqual(await p.evaluate(() => window.vibrations), [[20, 50, 20, 50, 40]], 'one haptic on finish');

    // a tab tapped while the workout is still opening wins
    await tap('#shClose');
    await p.waitForTimeout(400);
    await p.evaluate(() => T.goTo('sess'));
    await p.evaluate(() => T.goTo('hist'));
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => T.ui.view), 'hist', 'the newer screen change wins');

    assert.deepEqual(errors, []);
    console.log('Passed session loop: rest timer, undo log, undo skip, finish');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
