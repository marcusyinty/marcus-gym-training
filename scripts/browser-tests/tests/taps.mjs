import assert from 'node:assert/strict';
import { sleep } from '../chrome.mjs';
import { sample } from '../fixtures/seed.mjs';

// One finger, twice at the same spot
const twice = async (page, selector, gap, nth = 0) => {
  const spot = await page.spot(selector, nth);
  await page.tapAt(spot);
  await sleep(gap);
  await page.tapAt(spot);
  await sleep(700);
};
const setsDone = async (page) => Object.values((await page.data()).currentCycle.slots).reduce((sum, { sets }) => sum + Object.values(sets).filter(({ done }) => done).length, 0);

export default {
  'two quick taps never answer the question that comes up': async ({ open }) => {
    const clearSets = async (gap) => {
      const page = await open({ data: sample() });
      await page.tap('.home-top .round', 1);
      await twice(page, '[data-go=reset]', gap);
      assert.equal(await setsDone(page), 23, `the sets, ${gap} ms`);
      await page.close();
    };
    const startWeek = async (gap) => {
      const page = await open({ data: sample() });
      await page.menu('report');
      await twice(page, '[data-new-week]', gap);
      await page.shows('.is-sheet h2', 'Start a new week?');
      assert.equal((await page.data()).archivedCycles.length, 3, `the week, ${gap} ms`);
      await page.close();
    };
    const deleteEntry = async (gap) => {
      const page = await open({ data: sample() });
      await page.menu('body');
      await page.tap('[data-body-entry]');
      await twice(page, '[data-body-delete]', gap);
      await page.shows('.question', /^Delete/);
      assert.equal(Object.keys((await page.data()).body.entries).length, 24, `the entry, ${gap} ms`);
      await page.close();
    };
    for (const gap of [90, 200, 600]) await Promise.all([clearSets(gap), startWeek(gap), deleteEntry(gap)]);
  },

  'two quick taps never log a set that was not done': async ({ open }) => {
    for (const gap of [90, 250]) {
      const page = await open({ data: sample({ done: [2, 0, 0, 0, 0] }) });
      await page.exercise('incline-db-press');
      // On the keypad's "Done"
      await page.tap('.bar-number');
      await twice(page, '.keypad button', gap, 12);
      assert.equal(await setsDone(page), 2, `Done, ${gap} ms`);
      // On "Back to set 3"
      await page.tap('.ex-sets button', 0);
      await page.shows('[data-log]', 'Back to set 3');
      await twice(page, '[data-log]', gap);
      assert.equal(await setsDone(page), 2, `back, ${gap} ms`);
      await page.back();
      // On "Skip rest"
      await page.exercise('lat-pulldown');
      await page.log();
      await twice(page, '[data-skip]', gap);
      assert.equal(await setsDone(page), 3, `skip, ${gap} ms`);
      await page.shows('[data-log]', 'Log set 2');
      // On the button that puts the timer away: the exercise under it stays open
      await page.log();
      await twice(page, '.rest-top button', gap);
      await page.spot('[data-log]');
      await page.close();
    }
  },

  'a finger that slides a little still taps': async ({ open }) => {
    for (const drift of [{ x: 0, y: 8 }, { x: 0, y: -8 }, { x: 6, y: 6 }]) {
      const page = await open({ data: sample({ done: [2, 0, 0, 0, 0] }) });
      await page.exercise('lat-pulldown');
      const spot = await page.spot('[data-log]');
      await page.touch('touchStart', spot);
      await page.touch('touchMove', { x: spot.x + drift.x, y: spot.y + drift.y });
      await page.touch('touchEnd');
      await page.spot('[data-skip]');
      assert.equal(await setsDone(page), 3);
      await page.close();
    }
  },
};
