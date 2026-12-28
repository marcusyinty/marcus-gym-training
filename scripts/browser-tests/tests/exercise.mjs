import assert from 'node:assert/strict';
import { sleep } from '../chrome.mjs';
import { sample, week } from '../fixtures/seed.mjs';

const DAY = 24 * 60 * 60 * 1000;
const fresh = () => sample({ done: [0, 0, 0, 0, 0] });
const setsOf = async (page, slot) => (await page.data()).currentCycle.slots[slot]?.sets ?? {};
const shortly = ({ weight, reps, unit, done }) => `${weight} ${unit} × ${reps}${done ? '' : ' not done'}`;
const type = async (page, keys) => {
  for (const key of keys) await page.tap('.keypad button', key === 'delete' ? 11 : key === 'done' ? 12 : key === '.' ? 10 : key === '0' ? 9 : Number(key) - 1);
};

export default {
  'fills in from last time and logs set after set': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    // Last week: 55 × 9, 55 × 9, 55 × 8
    assert.equal(await page.numbers(), '55 × 9');
    await page.shows('.ex-info', /^Last \(.+\): 55 kg × 9$/);
    await page.shows('[data-log]', 'Log set 1');
    await page.log();
    await page.skipRest();
    await page.shows('[data-log]', 'Log set 2');
    await page.log();
    await page.skipRest();
    assert.equal(await page.numbers(), '55 × 8');
    await page.log();
    // The last one: the exercise closes behind the rest, and the row is ticked
    await page.skipRest();
    await page.until(() => document.querySelector('.ex').inert);
    await page.shows('.row[data-slot=lat-pulldown]', /Done, top set 55 kg × 9/);
    const sets = await setsOf(page, 'lat-pulldown');
    assert.deepEqual(Object.values(sets).map(shortly), ['55 kg × 9', '55 kg × 9', '55 kg × 8']);
    await page.shows('.week-chip', /3 of 89 sets/);
  },

  'two quick taps log one set': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    const spot = await page.spot('[data-log]');
    await page.tapAt(spot);
    await page.tapAt(spot);
    await sleep(700);
    assert.equal(Object.keys(await setsOf(page, 'lat-pulldown')).length, 1);
  },

  'the keypad types weight and reps, also from a real keyboard': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    await page.tap('.bar-number');
    await type(page, ['2', '2', '.', '5']);
    await page.shows('.bar-typing', /^22\.5 ?kg$/);
    await page.tap('.ex-fields button', 1); // on to the reps
    await type(page, ['1', '1', 'done']);
    assert.equal(await page.numbers(), '22.5 × 11');
    await page.tap('.bar-number');
    for (const key of ['1', '0', '0', ',', '5']) await page.key(key);
    await page.key('Backspace');
    await page.key('Enter');
    assert.equal(await page.numbers(), '100 × 11');
    // Nothing typed keeps the number; zero kilos is body weight
    await page.tap('.reps-number');
    await type(page, ['delete', 'done']);
    assert.equal(await page.numbers(), '100 × 11');
    await page.tap('.bar-number');
    await type(page, ['0', 'done']);
    assert.equal(await page.numbers(), 'Body weight × 11');
    await page.log();
    assert.deepEqual(Object.values(await setsOf(page, 'lat-pulldown')).map(shortly), [' kg × 11']);
  },

  'a weight between two marks of the ruler stays exactly as typed': async ({ open }) => {
    for (const [unit, keys, weight] of [
      ['kg', ['2', '2'], '22'],
      ['lbs', ['1', '3', '2', '.', '3'], '132.3'],
    ]) {
      const page = await open({ data: fresh(), unit });
      await page.exercise('lat-pulldown');
      await page.tap('.bar-number');
      await type(page, [...keys, 'done']);
      assert.equal(await page.numbers(), `${weight} × 9`);
      await page.log();
      await page.skipRest();
      assert.equal(await page.numbers(), `${weight} × 9`, 'the next set starts with what was just lifted');
      assert.equal(shortly((await setsOf(page, 'lat-pulldown'))[0]), `${weight} ${unit} × 9`);
      await page.shows('.ex-sets button', `Set 1 ${weight} × 9`);
    }
  },

  'the ruler, the arrow keys and the steps for the reps': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    await page.still();
    const { x, y } = await page.spot('.ruler');
    // 14 px a step; held still at the end, so it does not fly on
    await page.swipe({ x: x + 40, y }, { x: x - 16, y }, { rest: 120 });
    assert.equal(await page.numbers(), '65 × 9');
    await page.swipe({ x: x + 50, y }, { x: x - 48, y }, { steps: 8 });
    const flicked = parseFloat(await page.numbers());
    assert.ok(flicked > 65 + 7 * 2.5 && flicked < 400, `a flick goes further than the finger, not to ${flicked}`);
    await page.run(() => document.querySelector('.ruler').focus());
    const before = parseFloat(await page.numbers());
    await page.key('ArrowRight');
    assert.equal(parseFloat(await page.numbers()), before + 2.5);
    await page.tap('.reps button', 2);
    await page.tap('.reps button', 2);
    await page.tap('.reps button', 0);
    assert.match(await page.numbers(), / × 10$/);
  },

  'a logged set can be corrected and undone': async ({ open }) => {
    const page = await open({ data: sample({ done: [2, 0, 0, 0, 0] }) });
    await page.exercise('incline-db-press');
    await page.shows('[data-log]', 'Log set 3');
    await page.tap('.ex-sets button', 0);
    await page.shows('[data-log]', 'Back to set 3');
    await page.tap('.reps button', 2);
    await page.shows('[data-log]', 'Save set 1');
    await page.log();
    await page.shows('[data-log]', 'Log set 3');
    assert.equal(await page.run(() => document.querySelector('.rest').dataset.rest), 'none', 'a correction starts no rest');
    const [first] = Object.values(await setsOf(page, 'incline-db-press'));
    assert.equal(shortly(first), '45 kg × 9');
    assert.equal(first.tag, 'good', 'how it felt stays');
    // The feeling: another one, then none
    await page.tap('.ex-sets button', 0);
    await page.tap('.feel button[data-tag=easy]');
    await page.shows('.ex-sets button', /Easy/);
    assert.equal((await setsOf(page, 'incline-db-press'))[0].tag, 'easy');
    await page.tap('.feel button[data-tag=easy]');
    assert.equal((await setsOf(page, 'incline-db-press'))[0].tag, undefined);
    await page.tap('.ex-undo');
    await page.shows('[data-log]', 'Log set 1');
    assert.equal(await page.numbers(), '45 × 9', 'the numbers are kept');
    assert.equal(shortly((await setsOf(page, 'incline-db-press'))[0]), '45 kg × 9 not done');
  },

  'numbers typed for a set wait until it is logged': async ({ open }) => {
    const page = await open({ data: sample({ done: [1, 0, 0, 0, 0] }) });
    await page.exercise('incline-db-press');
    await page.tap('.bar-number');
    await type(page, ['5', '0', 'done']);
    await page.tap('.reps button', 2);
    const typed = await page.numbers();
    assert.match(typed, /^50 × /);
    // A look at the first set, then at another exercise. Changed but not saved, a logged set stays as it is.
    await page.tap('.ex-sets button', 0);
    assert.equal(await page.numbers(), '45 × 8');
    await page.tap('.reps button', 2);
    await page.shows('[data-log]', 'Save set 1');
    await page.tap('.ex-sets button', 1);
    assert.equal(await page.numbers(), typed);
    await page.tap('.ex-sets button', 0);
    assert.equal(await page.numbers(), '45 × 8');
    await page.log();
    assert.equal(await page.numbers(), typed);
    await page.back();
    await page.exercise('lat-pulldown');
    assert.equal(await page.numbers(), '55 × 9');
    await page.back();
    await page.exercise('incline-db-press');
    assert.equal(await page.numbers(), typed);
    // In the other unit, and back
    await page.tap('.bar-unit');
    await page.tap('.ex-sets button', 0);
    await page.tap('.ex-sets button', 1);
    assert.match(await page.numbers(), /^110\.2 × /);
    await page.tap('.bar-unit');
    assert.equal(await page.numbers(), typed);
    await page.log();
    await page.skipRest();
    // Logged, then undone: the numbers of that set again; the next set follows its own rules
    await page.tap('.ex-sets button', 2);
    assert.match(await page.numbers(), /^50 × /);
    assert.equal(Object.values(await setsOf(page, 'incline-db-press')).length, 2);
  },

  'numbers typed in the old app but never ticked are filled in': async ({ open }) => {
    const data = fresh();
    data.currentCycle.slots['lat-pulldown'] = {
      slotId: 'lat-pulldown',
      exerciseId: 'lat-pulldown',
      performedExerciseId: 'lat-pulldown',
      sets: { 0: { weight: '61.3', reps: '7', unit: 'kg', done: false }, 1: { weight: '62', reps: '', unit: 'kg', done: false } },
    };
    const page = await open({ data });
    await page.exercise('lat-pulldown');
    assert.equal(await page.numbers(), '61.3 × 7');
    await page.tap('.ex-sets button', 1);
    assert.equal(await page.numbers(), '62 × 9', 'the missing half comes from last time');
    await page.back();
    assert.deepEqual(Object.values(await setsOf(page, 'lat-pulldown')).map(shortly), ['61.3 kg × 7 not done', '62 kg ×  not done'], 'looking changes nothing');
  },

  'says when it is time for more weight': async ({ open }) => {
    const start = Date.now() - 7 * DAY;
    const last = week('w1', start, { end: start + 6 * DAY });
    for (const set of Object.values(last.slots['lat-pulldown'].sets)) set.reps = '10';
    const page = await open({ data: { ...fresh(), archivedCycles: [last] } });
    await page.shows('.row[data-slot=lat-pulldown]', /go up to 57\.5 kg/);
    await page.exercise('lat-pulldown');
    await page.shows('.ex-hint', 'Every set hit 10 last time. Go up to 57.5 kg');
    await page.tap('.ex-hint');
    assert.equal(await page.numbers(), '57.5 × 8');
    await page.log();
    await page.skipRest();
    assert.equal(await page.count('.ex-hint'), 0, 'said once, not at every set');
    assert.equal(await page.numbers(), '57.5 × 8');
  },

  'kg and lbs on the bar: converted to look at, saved as entered': async ({ open }) => {
    const page = await open({ data: sample({ done: [1, 0, 0, 0, 0] }) });
    await page.exercise('incline-db-press');
    await page.tap('.bar-unit');
    await page.shows('.bar-unit', 'lbs');
    assert.equal(await page.numbers(), '99.2 × 7');
    await page.shows('.ex-sets button', 'Set 1Good 99.2 × 8');
    await page.tap('.reps button', 2);
    await page.log();
    const sets = await setsOf(page, 'incline-db-press');
    assert.equal(shortly(sets[0]), '45 kg × 8');
    assert.equal(shortly(sets[1]), '99.2 lbs × 8');
    assert.equal((await page.storage()).aesthetic_recomp_unit_v1, 'lbs');
  },

  'the full picture can be paused, and a finger goes through the movement': async ({ open }) => {
    const page = await open({ data: fresh(), video: true });
    const at = () => page.run(() => document.querySelector('.ex video').currentTime);
    const isPlaying = () => page.run(() => !document.querySelector('.ex video').paused);
    await page.exercise('lat-pulldown');
    await page.until(() => document.querySelector('.ex video.is-playing'));
    await page.tapAt({ x: 195, y: 180 });
    await page.tap('.ex-player button');
    await page.shows('.ex-player button', '');
    assert.equal(await isPlaying(), false);
    const paused = await at();
    // A third of the width is a third of the three seconds. The picture stays paused.
    await page.swipe({ x: 60, y: 400 }, { x: 190, y: 405 }, { rest: 200 });
    await page.until(() => !document.querySelector('.ex video').seeking);
    assert.ok(Math.abs((await at()) - Math.min(paused + 1, 2.95)) < 0.15, `${paused} s, then ${await at()} s`);
    assert.equal(await isPlaying(), false);
    // The line: a tap goes there
    const line = await page.run(() => document.querySelector('.ex-line').getBoundingClientRect().toJSON());
    await page.tapAt({ x: line.x + line.width / 2, y: line.y + line.height / 2 });
    await page.until(() => Math.abs(document.querySelector('.ex video').currentTime - 1.5) < 0.15);
    assert.equal(await page.run(() => document.querySelector('.ex-line').getAttribute('aria-valuenow')), '50');
    await page.tap('.ex-player button');
    await page.until(() => !document.querySelector('.ex video').paused);
    // Back to the panel, where it always plays
    await page.tap('.ex-player button');
    await page.tapAt({ x: 195, y: 180 });
    await page.spot('[data-log]');
    await page.until(() => !document.querySelector('.ex video').paused);
  },

  'the picture opens over everything; pulling down closes the exercise': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    await page.still();
    const under = (y) => page.run((at) => document.elementFromPoint(195, at).closest('.ex-panel, .ex-words, .ex-hero, .ex-player').className, y);
    assert.equal(await under(700), 'ex-panel');
    await page.tapAt({ x: 195, y: 130 });
    await page.still();
    // Nothing of what was there before can be hit by accident
    for (const y of [330, 400, 700]) assert.equal(await under(y), 'ex-player');
    await page.tapAt({ x: 195, y: 400 });
    await page.still();
    assert.equal(await under(700), 'ex-panel');
    await page.swipe({ x: 195, y: 150 }, { x: 200, y: 420 });
    await page.until(() => document.querySelector('.ex').inert);
    await page.still();
    await page.spot('.row[data-slot=lat-pulldown]');
  },
};
