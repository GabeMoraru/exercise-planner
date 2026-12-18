// Usual week shows on the calendar. Run: node test/calendar.js (needs Playwright + Chromium).
// A weekday's Lift/No lift tap must visibly change that weekday's days ahead, even where no workout moves.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import open from './support/app.js';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport: {width: 390, height: 844}});
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00'));
  await open(page);
  for (const selector of ['#go', '[data-gid]', '#gymForm .primary', '#setupDone']) await page.click(selector);
  // Wednesday is No lift for a new user; Dec 23 and 30 have no workout either way
  const wednesdays = ['2026-12-23', '2026-12-30'];
  const look = () =>
    page.evaluate(
      (days) =>
        days.map((d) => {
          const tile = document.querySelector(`.cd[data-day="${d}"]`);
          return {state: tile.className, background: getComputedStyle(tile).backgroundColor};
        }),
      wednesdays,
    );
  const noLift = await look();
  assert(
    noLift.every((x) => x.state.includes('rest')),
    'Wednesdays start as No lift',
  );
  await page.click('[data-wd="3"][data-mode=pref]');
  await page.waitForTimeout(600);
  const lift = await look();
  // channels summed: near-identical greys (about 18 apart) read as no change on a phone
  const distance = (a, b) => {
    const [x, y] = [a, b].map((c) => c.match(/\d+/g).map(Number));
    return x.slice(0, 3).reduce((sum, v, k) => sum + Math.abs(v - y[k]), 0);
  };
  lift.forEach((x, i) =>
    assert(
      distance(x.background, noLift[i].background) > 40,
      `${wednesdays[i]} barely changes after Wednesday turned Lift: ${noLift[i].background} -> ${x.background}`,
    ),
  );
  await page.click('[data-wd="3"][data-mode=rest]');
  await page.waitForTimeout(600);
  assert.deepEqual(await look(), noLift, 'No lift again restores the Wednesdays');
  console.log('Passed Usual week shows on the calendar');
} finally {
  await browser.close();
}
