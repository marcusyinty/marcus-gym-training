import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sleep } from '../chrome.mjs';
import { sample, SETS } from '../fixtures/seed.mjs';

const allBut = (sets) => SETS.map((count, day) => (day === 4 ? count - sets : count));
const jpegSize = (file) => {
  const bytes = readFileSync(file);
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
    if (bytes[at + 1] >= 0xc0 && bytes[at + 1] <= 0xc2) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
  }
  return null;
};

export default {
  'the last set of a day turns the three lights on, then the next day rolls in': async ({ open }) => {
    const page = await open({ data: sample({ done: [18, 14, 0, 0, 0] }) });
    await page.exercise('standing-calf-raises');
    await page.log();
    await page.spot('.finish .main-button');
    await page.shows('.finish h2', 'Day 2 done');
    assert.equal(await page.run(() => document.querySelector('.rest').dataset.rest), 'none', 'no rest after the last set');
    await page.until(() => document.querySelector('.finish-number').textContent === '15');
    const totals = await page.texts('.finish dl > div');
    assert.equal(totals.length, 3);
    assert.match(totals[1], /^Total lifted [\d,]+ kg/);
    assert.match(totals[2], /^Time \d+ min/);
    await page.tap('.finish .main-button');
    await page.until(() => document.querySelectorAll('.rack button')[2].getAttribute('aria-current') === 'page');
  },

  'undone at once, the last set of a day brings no lights': async ({ open }) => {
    const page = await open({ data: sample({ done: [18, 14, 0, 0, 0] }) });
    await page.exercise('standing-calf-raises');
    await page.log();
    await page.tap('.ex-undo');
    await sleep(1900);
    assert.equal(await page.run(() => document.querySelector('.finish').inert), true);
    await page.shows('[data-log]', 'Log set 3');
  },

  'the last set of the week leads to the report, once; then a new week begins': async ({ open }) => {
    const page = await open({ data: sample({ done: allBut(1) }) });
    await page.exercise('45-degree-back-extension');
    await page.log();
    await page.shows('.finish .main-button', 'See your week');
    await page.tap('.finish .main-button');
    await page.shows('.is-screen h2', 'Week 4');
    await page.shows('.report-headline .sr-only', /^[\d,]+ kg$/);
    assert.equal(await page.count('.report blockquote'), 1);
    await page.reload();
    await page.gone('.is-screen');

    await page.tap('.week-chip');
    await page.tap('[data-new-week]');
    await page.shows('.is-sheet .sheet-text', /^Week 4 has 89 sets done\./);
    // The safe answer first
    await page.tap('.is-sheet .side-button');
    await page.gone('.is-sheet');
    assert.equal((await page.data()).archivedCycles.length, 3);
    await page.tap('[data-new-week]');
    await page.tap('[data-new-week-confirm]');
    await page.shows('.week-chip', 'Week 5 0 of 89 sets');
    await page.until(() => document.querySelector('.rack button').getAttribute('aria-current') === 'page');
    const data = await page.data();
    assert.equal(data.archivedCycles.length, 4);
    assert.deepEqual(data.currentCycle.slots, {});
    assert.equal(data.archivedCycles[3].id, 'w4');
    await page.reload();
    await page.shows('.week-chip', 'Week 5 0 of 89 sets');
  },

  'the report of a running week; its picture is saved as a poster': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.tap('.week-chip');
    await page.still();
    assert.deepEqual(await page.texts('.report-day h3 small'), ['18/18', '5/15', '0/19', '0/22', '0/15']);
    assert.equal(await page.count('.report-day li'), 11, 'exercises are listed for the days that were started');
    const { name, file } = await page.download(() => page.tap('[data-save-image]'));
    assert.match(name, /\.jpg$/);
    const [width, height] = jpegSize(file);
    assert.ok(width >= 1080 && height > width, `${width} × ${height}`);
    await page.shows('[data-save-image]', 'Saved');
  },

  'past weeks: a list, the newest first, and each one\'s report': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.menu('weeks');
    const weeks = await page.texts('[data-past-week]');
    assert.deepEqual(weeks.map((text) => text.slice(0, 6)), ['Week 3', 'Week 2', 'Week 1']);
    assert.match(weeks[0], /89 sets done/);
    await page.tap('[data-past-week="1"]');
    await page.shows('.is-report h2', 'Week 1');
    assert.equal(await page.count('[data-new-week]'), 0);
    assert.equal(await page.count('.report-day'), 5);
    await page.back();
    await page.spot('[data-past-week="1"]');
    await page.back();
    await page.spot('.week-chip');
  },

  'an empty week: nothing to report, nothing to start': async ({ open }) => {
    const page = await open();
    await page.tap('.week-chip');
    await page.shows('.report-empty', /./);
    assert.equal(await page.count('[data-new-week], [data-save-image]'), 0);
    await page.tap('.is-screen .round');
    await page.menu('weeks');
    await page.shows('.is-screen .panel-body', /No past weeks yet\./);
  },

  'clearing a day or the week leaves past weeks and bests alone': async ({ open }) => {
    const start = sample();
    const page = await open({ data: start });
    await page.menu('reset');
    await page.shows('[data-reset=day]', 'Clear day 2');
    await page.tap('[data-reset=day]');
    await page.shows('.week-chip', 'Week 4 18 of 89 sets');
    const afterDay = await page.data();
    assert.deepEqual(Object.keys(afterDay.currentCycle.slots).filter((slot) => Object.values(afterDay.currentCycle.slots[slot].sets).some((set) => set.done)).length, 6);
    await page.menu('reset');
    await page.tap('[data-reset=all]');
    await page.shows('.week-chip', 'Week 4 0 of 89 sets');
    const data = await page.data();
    assert.deepEqual(data.archivedCycles, start.archivedCycles);
    assert.deepEqual(data.bests, start.bests);
  },
};
