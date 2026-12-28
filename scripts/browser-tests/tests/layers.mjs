import assert from 'node:assert/strict';
import { sleep } from '../chrome.mjs';
import { sample } from '../fixtures/seed.mjs';

const focused = (page) => page.run(() => {
  const { activeElement: element } = document;
  return element.dataset.log !== undefined ? 'log' : `${element.tagName.toLowerCase()}.${element.className}`;
});
const steps = (page) => page.run(() => window.history.state?.layer ?? 0);

export default {
  'going back closes one layer at a time and never leaves the site': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.exercise('rdl');
    await page.tap('[data-details]');
    await page.tap('[data-note] button');
    await page.shows('.is-sheet h2', /^Note for/);
    await page.back();
    await page.shows('.is-sheet h2', /^RDL|Romanian/i);
    await page.back();
    await page.spot('[data-log]');
    await page.tap('.bar-number'); // the keypad is a layer too
    await page.spot('.keypad button');
    await page.back();
    await page.spot('[data-log]');
    await page.back();
    await page.spot('.row[data-slot=rdl]');
    await page.still();
    assert.equal(await steps(page), 0);
    // Closed by hand, the steps are taken back as well
    await page.menu('body');
    await page.tap('[data-body-add]');
    await page.tap('.is-sheet .round');
    await page.tap('.is-screen .round');
    await page.spot('.week-chip');
    await page.still();
    assert.equal(await steps(page), 0);
  },

  'Escape does the same; the focus goes in and comes back': async ({ open }) => {
    const page = await open({ data: sample(), touch: false, width: 1200, height: 800 });
    await page.tap('.home-top .round', 1);
    await page.tap('[data-go=body]');
    await page.still();
    assert.equal(await focused(page), 'div.panel-card');
    await page.tap('[data-body-height]');
    await page.until(() => document.activeElement.matches('.is-sheet input'));
    await page.key('Escape');
    await page.until(() => document.activeElement.matches('[data-body-height]'));
    await page.key('Escape');
    // The menu it came from is gone: back to the menu button
    await page.until(() => document.activeElement.matches('.home-top .round'));
    await page.tap('.row', 2);
    await page.until(() => document.activeElement.matches('.ex'));
    await page.key('Escape');
    await page.until(() => document.activeElement.matches('.row'));
  },

  'pulled down, a sheet and a screen close; scrolled, they stay': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.exercise('rdl');
    await page.tap('[data-details]');
    await page.still();
    await page.swipe({ x: 200, y: 600 }, { x: 204, y: 330 }, { rest: 60 });
    await page.until(() => document.querySelector('.is-sheet .panel-body').scrollTop > 100);
    await sleep(300);
    await page.swipe({ x: 200, y: 330 }, { x: 204, y: 420 }, { rest: 60 });
    await page.still();
    assert.equal(await page.count('.is-sheet'), 1, 'scrolling back up does not close it');
    await page.run(() => void (document.querySelector('.is-sheet .panel-body').scrollTop = 0));
    await page.still();
    await page.swipe({ x: 200, y: 330 }, { x: 204, y: 600 });
    await page.gone('.is-sheet');
    await page.back();
    await page.tap('.week-chip');
    await page.still();
    // A little is not enough: it springs back
    await page.swipe({ x: 200, y: 200 }, { x: 204, y: 260 }, { rest: 120 });
    await page.still();
    assert.equal(await page.count('.is-report'), 1);
    await page.swipe({ x: 200, y: 200 }, { x: 204, y: 560 });
    await page.gone('.is-report');
  },

  'a layer that is still closing can be opened again, or another one': async ({ open }) => {
    const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }) });
    const [first, second] = [await page.spot('.row', 0), await page.spot('.row', 2)];
    for (const point of [first, second, first]) {
      await page.tapAt(point);
      await page.until(() => !document.querySelector('.ex').inert);
      await page.back();
      await page.until(() => document.querySelector('.ex').inert);
    }
    await page.tapAt(second);
    await page.still();
    await page.shows('.ex-words h2', /Machine Shoulder Press/i);
    await page.log();
    await page.skipRest();
    await page.back();
    await page.still();
    assert.deepEqual(Object.keys((await page.data()).currentCycle.slots), ['machine-shoulder-press']);
    // Every row can be seen again
    assert.deepEqual(await page.run(() => [...document.querySelectorAll('.row')].filter((row) => getComputedStyle(row).opacity !== '1').length), 0);
  },

  'less motion: everything is there at once and nothing goes on moving': async ({ open }) => {
    const page = await open({ data: sample({ done: [18, 14, 0, 0, 0] }), reduced: true });
    await page.exercise('standing-calf-raises');
    const { top } = await page.run(() => document.querySelector('.ex').getBoundingClientRect().toJSON());
    assert.equal(top, 0);
    await page.log();
    await page.until(() => document.querySelector('.finish-number')?.textContent === '15');
    await page.still();
    await page.tap('.finish .main-button');
    await page.still();
    await page.exercise('flat-db-press');
    await page.log();
    await page.spot('[data-skip]');
    // The liquid drains, but without waves: every point of its surface has the same height
    const heights = await page.run(() => [...document.querySelector('.rest-wet').style.clipPath.matchAll(/-?[\d.]+[ ,](-?[\d.]+)/g)].map((point) => Math.round(point[1])));
    assert.ok(heights.length > 4 && new Set(heights).size <= 2, `one surface and the floor, not ${[...new Set(heights)]}`);
  },

  'nothing is drawn while nothing moves': async ({ open }) => {
    const page = await open({ data: sample() });
    const drawn = () => page.run(async () => {
      const before = window.framesAsked;
      await new Promise((resolve) => setTimeout(resolve, 600));
      return window.framesAsked - before;
    });
    assert.equal(await drawn(), 0, 'on the day pages');
    await page.exercise('rdl');
    await page.still();
    assert.equal(await drawn(), 0, 'on the exercise');
    await page.back();
    await page.still();
    await page.tap('.week-chip');
    await page.still();
    assert.equal(await drawn(), 0, 'on the report');
  },
};
