import assert from 'node:assert/strict';
import { sample } from '../fixtures/seed.mjs';

const fresh = () => sample({ done: [0, 0, 0, 0, 0] });
const slotOf = async (page, slot) => (await page.data()).currentCycle.slots[slot];

export default {
  'details: last time, the best set and the strength line': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('incline-db-press');
    await page.tap('[data-details]');
    await page.shows('.is-sheet h2', /Incline DB Press/i);
    await page.still();
    assert.deepEqual(await page.texts('[data-last-time] li'), ['45 kg × 7 Set 1Good', '45 kg × 7 Set 2', '45 kg × 6 Set 3Max']);
    assert.match(await page.text('[data-best]'), /45 kg × 8$/);
    // Three weeks: 40 × 7, 42.5 × 8, 45 × 7. The finger reads each one.
    await page.shows('[data-strength] .chart-read', /^45 kg × 7 Week 3, about \d+ kg for one rep$/);
    const { x, y } = await page.spot('[data-strength] .chart');
    await page.swipe({ x: x + 100, y }, { x: 60, y: y + 4 });
    await page.shows('[data-strength] .chart-read', /^40 kg × 7 Week 1, about \d+ kg for one rep$/);
    await page.back();
    await page.spot('[data-log]');
  },

  'a note: up to 3 lines and 200 characters; saving it empty deletes it': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('lat-pulldown');
    assert.equal(await page.count('.ex-note'), 0);
    await page.tap('[data-details]');
    await page.tap('[data-note] button');
    await page.until(() => document.activeElement?.matches('[data-remark-input]'));
    await page.send('Input.insertText', { text: 'Knee pad on 4\nThumbs over' });
    await page.shows('[data-remark-counter]', '25/200');
    await page.tap('[data-remark-save]');
    await page.shows('[data-note] .note-text', 'Knee pad on 4 Thumbs over');
    await page.back();
    await page.shows('.ex-note', 'Knee pad on 4');
    assert.equal((await page.data()).remarks['lat-pulldown'], 'Knee pad on 4\nThumbs over');

    await page.tap('.ex-note');
    await page.fill('[data-remark-input]', `a\nb\nc\nd ${'x'.repeat(300)}`);
    const text = await page.run(() => document.querySelector('[data-remark-input]').value);
    assert.ok(text.length <= 200 && text.split('\n').length <= 3, `cut off: ${JSON.stringify(text)}`);
    await page.tap('.is-sheet .side-button'); // Cancel
    await page.shows('.ex-note', 'Knee pad on 4');
    await page.tap('.ex-note');
    await page.fill('[data-remark-input]', '');
    await page.tap('[data-remark-save]');
    await page.gone('.ex-note');
    assert.equal((await page.data()).remarks['lat-pulldown'], undefined);
  },

  'swap: another exercise for this week, back again, and its own numbers': async ({ open }) => {
    const page = await open({ data: fresh() });
    await page.exercise('incline-db-press');
    await page.tap('[data-swap]');
    await page.still();
    const [own, other] = await page.run(() => [...document.querySelectorAll('[data-swap-choice]')].map((choice) => choice.dataset.swapChoice));
    assert.equal(own, 'incline-db-press');
    await page.tap(`[data-swap-choice="${other}"]`);
    await page.gone('.is-sheet');
    await page.still();
    const name = await page.text('.ex-words h2');
    assert.doesNotMatch(name, /Incline DB Press/i);
    assert.equal(await page.count('.ex-note'), 0, 'the note belongs to the other exercise');
    await page.log();
    await page.skipRest();
    assert.equal((await slotOf(page, 'incline-db-press')).performedExerciseId, other);
    // A logged set blocks the way back
    await page.tap('[data-swap]');
    await page.shows('[data-swap-message]', /^You already logged sets of this exercise this week/);
    assert.ok(await page.run(() => [...document.querySelectorAll('[data-swap-choice]')].every((choice) => choice.disabled)));
    await page.back();
    await page.tap('.ex-sets button', 0);
    await page.tap('.ex-undo');
    // Its numbers are still there: asked before they are cleared
    await page.tap('[data-swap]');
    await page.tap('[data-swap-choice="incline-db-press"]');
    await page.tap('[data-swap-confirm] .side-button');
    await page.tap('[data-swap-choice="incline-db-press"]');
    await page.tap('[data-swap-confirm] .main-button');
    await page.shows('.ex-words h2', /Incline DB Press/i);
    assert.equal(await page.numbers(), '45 × 7');
    await page.back();
    await page.shows('.row[data-slot=incline-db-press]', /Incline DB Press.*3 sets of 6–8/i);
  },
};
