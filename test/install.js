// Run with Playwright. The Add to Home Screen guide: in iPhone Safari it ends onboarding, plays every step and fits
// small phones, and pauses like the exercise demos; opened from the Home Screen, or on other browsers, it never shows.
import assert from 'node:assert/strict';
import open, {launch} from './support/app.js';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';

/** a new user through gym setup and the schedule, to Start my plan */
async function finishOnboarding(p) {
  const tap = (selector) => p.locator(selector).first().tap();
  await tap('#go');
  await tap('[data-gid]');
  await tap('#gymForm .primary');
  await tap('#setupDone');
  await tap('#viewPlan');
  await p.waitForTimeout(400);
}

(async () => {
  const browser = await launch();
  try {
    await Promise.all(
      [
        [320, 568, IPHONE_SAFARI, false],
        [390, 844, IPHONE_SAFARI, false],
        [390, 844, IPHONE_SAFARI, true],
        [390, 844, undefined, false],
      ].map(async ([width, height, userAgent, homeScreen]) => {
        const context = await browser.newContext({viewport: {width, height}, hasTouch: true, userAgent});
        if (homeScreen)
          await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value: true}));
        const p = await context.newPage();
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await open(p);
        await finishOnboarding(p);
        const guide = p.locator('dialog .a2hsScreen');
        assert.equal(await p.evaluate(() => T.ui.view), 'today', 'onboarding ends on Today');
        if (!userAgent || homeScreen) {
          assert.equal(await guide.count(), 0, 'no guide outside iPhone Safari');
          return;
        }
        // every scene plays; the touch dot rests on the element each tap names, and is gone on the Home Screen.
        // Watches the clip as it runs, so a slow runner that skips ahead still sees every scene.
        const seen = await p.evaluate(
          () =>
            new Promise((resolve) => {
              const landed = new Set(),
                screen = document.querySelector('.a2hsScreen'),
                touch = document.querySelector('.a2hsTouch');
              const look = () => {
                const k = screen.dataset.step,
                  target = document.querySelector(`[data-target="${k}"]`);
                if (!target) {
                  if (!touch.classList.contains('shown')) landed.add(k);
                } else {
                  const a = target.getBoundingClientRect(),
                    b = touch.getBoundingClientRect();
                  const x = b.left + b.width / 2,
                    y = b.top + b.height / 2;
                  if (x > a.left && x < a.right && y > a.top && y < a.bottom) landed.add(k);
                }
                if (landed.size === 6) resolve([...landed]);
                else requestAnimationFrame(look);
              };
              look();
            }),
        );
        assert.equal(seen.length, 6, `the dot presses every tap and hides on the Home Screen (${width}px)`);
        // Pause holds the clip; Play picks up where it was
        await p.locator('#a2hsPlay').tap();
        const held = await p.locator('.a2hsScreen').getAttribute('data-step');
        await p.waitForTimeout(3500);
        assert.equal(await p.locator('.a2hsScreen').getAttribute('data-step'), held, 'paused clip holds its scene');
        // measured while paused: a scene's text pulse can briefly overflow
        const dialog = await p.evaluate(() => {
          const d = document.querySelector('dialog');
          const say = document.querySelector('.a2hsSay'),
            kids = [...d.querySelectorAll('*')]
              .map((e) => [e.className.baseVal ?? e.className, Math.round(e.getBoundingClientRect().bottom)])
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3);
          const dbg = JSON.stringify([
            d.scrollHeight,
            d.clientHeight,
            say.offsetHeight,
            document.querySelector('.a2hsScreen').dataset.step,
            kids,
            getComputedStyle(say).fontFamily,
          ]);
          return {scroll: d.scrollHeight - d.clientHeight, dbg};
        });
        assert.equal(dialog.scroll, 0, `the guide fits without scrolling (${width}×${height}) ${dialog.dbg}`);
        await p.locator('#a2hsPlay').tap();
        await p.waitForFunction((was) => document.querySelector('.a2hsScreen').dataset.step !== was, held);
        await p.locator('#a2hsDone').tap();
        await guide.waitFor({state: 'detached', timeout: 3000}).catch(() => assert.fail('Got it closes the guide'));
        assert.deepEqual(errors, []);
      }),
    );
    console.log('Passed Add to Home Screen guide');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
