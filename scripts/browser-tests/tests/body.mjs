import assert from 'node:assert/strict';
import { bodyEntries, localDay, sample } from '../fixtures/seed.mjs';

const DAY = 24 * 60 * 60 * 1000;
const bodyOf = async (page) => (await page.data())?.body;
const save = (page) => page.tap('[data-body-save]');

export default {
  'the first entry, with a decimal comma; wrong input is explained': async ({ open }) => {
    const page = await open();
    await page.menu('body');
    await page.shows('[data-body-chart]', 'Your weight chart appears here once you add entries.');
    await page.tap('[data-body-add]');
    await page.until(() => document.activeElement?.name === 'weight');
    await save(page);
    await page.shows('[data-problem]', 'Enter your weight.');
    await page.fill('input[name=weight]', '7o');
    await save(page);
    await page.shows('[data-problem]', /^Use numbers only/);
    await page.fill('input[name=weight]', '720');
    await save(page);
    await page.shows('[data-problem]', /^Weight must be between .+ kg\.$/);
    await page.fill('input[name=weight]', '72,4');
    await page.fill('input[name=waist]', '80');
    await save(page);
    await page.gone('.is-sheet');
    const today = localDay(Date.now());
    await page.shows(`[data-body-entry="${today}"]`, /waist 80 cm.*72\.4 kg$/);
    await page.shows('[data-body-picked]', '72.4 kg');
    const { entries } = await bodyOf(page);
    assert.equal(entries[today].weight.value, '72.4');
    assert.equal(entries[today].weight.unit, 'kg');
  },

  'an entry is never replaced or deleted without asking': async ({ open }) => {
    const page = await open({ data: sample() });
    const today = localDay(Date.now());
    const old = localDay(Date.now() - 3 * DAY);
    const before = (await bodyOf(page)).entries;
    await page.menu('body');
    await page.tap('[data-body-add]');
    await page.fill('input[name=weight]', '70');
    await save(page);
    await page.shows('.question', new RegExp(`Replace the entry for .+\\? It has ${before[today].weight.value.replace('.', '\\.')} kg`));
    await page.tap('.question .side-button');
    assert.deepEqual((await bodyOf(page)).entries, before);
    await save(page);
    await page.tap('[data-body-replace]');
    await page.gone('.is-sheet');
    assert.equal((await bodyOf(page)).entries[today].weight.value, '70');

    // An old one moves to another day, then goes
    await page.tap(`[data-body-entry="${old}"]`);
    const moved = localDay(Date.now() - 4 * DAY);
    await page.pickDate('input[name=day]', moved);
    await save(page);
    await page.gone('.is-sheet');
    let { entries } = await bodyOf(page);
    assert.equal(entries[old], undefined);
    assert.deepEqual(entries[moved].weight, before[old].weight);
    await page.tap(`[data-body-entry="${moved}"]`);
    await page.tap('[data-body-delete]');
    await page.tap('[data-body-delete-confirm]');
    await page.gone('.is-sheet');
    ({ entries } = await bodyOf(page));
    assert.equal(entries[moved], undefined);
    assert.equal(Object.keys(entries).length, 23);
  },

  'height, in centimetres and in inches': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.menu('body');
    await page.shows('[data-body-height]', 'Height 175 cm');
    await page.tap('[data-body-height]');
    await page.fill('.is-sheet input', '30');
    await page.tap('[data-height-save]');
    await page.shows('[data-problem]', /^Height must be between/);
    await page.fill('.is-sheet input', '181.5');
    await page.tap('[data-height-save]');
    await page.shows('[data-body-height]', 'Height 181.5 cm');
    await page.tap('[data-body-height]');
    await page.tap('[data-height-remove]');
    await page.shows('[data-body-height]', 'Height Not set');
    assert.equal((await bodyOf(page)).height, undefined);

    const inches = await open({ data: sample(), unit: 'lbs' });
    await inches.menu('body');
    await inches.shows('[data-body-height]', 'Height 68.9 in');
    await inches.shows('[data-body-picked]', /^1\d\d(\.\d)? lbs$/);
    assert.equal((await bodyOf(inches)).height.value, '175');
  },

  'the chart is read with a finger; the ranges zoom; the list grows': async ({ open }) => {
    const entries = bodyEntries(80);
    const page = await open({ data: { ...sample(), body: { entries } } });
    const days = Object.keys(entries).sort();
    const reads = (index) => page.shows('[data-body-picked]', `${entries[days[index]].weight.value} kg`);
    await page.menu('body');
    await reads(79);
    const { x, y } = await page.spot('[data-body-chart] .chart');
    await page.swipe({ x, y }, { x: 40, y: y + 5 });
    await page.still();
    // 90 days: the last 30 entries. The finger at the left edge reads the first of them.
    await reads(50);
    await page.tap('[data-body-chart] .segmented button', 2);
    await page.still();
    await page.run(() => document.querySelector('[data-body-chart] .chart').focus());
    await page.key('Home');
    await reads(0);
    await page.key('End');
    await reads(79);
    assert.equal(await page.count('[data-body-entry]'), 30);
    await page.tap('[data-body-more]');
    await page.until(() => document.querySelectorAll('[data-body-entry]').length === 60);
    await page.tap('[data-body-more]');
    await page.until(() => document.querySelectorAll('[data-body-entry]').length === 80);
    assert.equal(await page.count('[data-body-more]'), 0);
  },

  'body values are seen on the body screen only, and are never sent': async ({ open }) => {
    // Numbers that appear nowhere else, in both units
    const secrets = /88\.8|195\.9|77\.7|30\.6|101\.1|39\.8|188\.8|74\.4/g;
    const entry = { weight: { value: '88.88', unit: 'kg' }, waist: { value: '77.77', unit: 'cm' }, hips: { value: '101.11', unit: 'cm' } };
    const body = { entries: { [localDay(Date.now())]: entry }, height: { value: '188.88', unit: 'cm' } };
    const collectPaint = 'window.painted = ""; for (const name of ["fillText", "strokeText"]) { const paint = CanvasRenderingContext2D.prototype[name]; CanvasRenderingContext2D.prototype[name] = function (text, ...rest) { window.painted += ` ${text}`; return paint.call(this, text, ...rest); }; }';
    for (const unit of ['kg', 'lbs']) {
      const page = await open({ data: { ...sample(), body }, unit, reduced: true, before: collectPaint });
      const seen = () => page.run(() => `${document.title} ${document.documentElement.outerHTML} ${window.painted}`);
      const leaks = [];
      const look = async (where) => {
        const found = (await seen()).match(secrets);
        if (found) leaks.push(`${where} (${unit}): ${found.join()}`);
      };
      for (const day of [1, 2, 3, 4, 5]) {
        await page.day(day);
        await look(`day ${day}`);
      }
      await page.tap('.home-top .round', 1);
      await page.still();
      await look('menu');
      await page.back();
      await page.gone('.is-sheet');
      for (const target of ['report', 'weeks', 'data', 'about']) {
        await page.menu(target);
        if (target === 'report') assert.doesNotMatch((await page.download(() => page.tap('[data-save-image]'))).name, secrets);
        await look(target);
        await page.back();
        await page.gone('.panel');
      }
      assert.match(await page.run(() => window.painted), /Upper A/); // the picture of the report was looked at
      await page.menu('body');
      assert.match(await seen(), secrets); // and so would be found
      assert.deepEqual(leaks, []);
      assert.doesNotMatch(page.requests.join('\n'), secrets);
      const stored = Object.entries(await page.storage()).filter(([, text]) => text.match(secrets));
      assert.deepEqual(stored.map(([key]) => key), ['aesthetic_recomp_v3']);
    }
  },
};
