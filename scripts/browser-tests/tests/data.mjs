import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SCRATCH } from '../chrome.mjs';
import { DATA_KEY } from '../page.mjs';
import { localDay, sample } from '../fixtures/seed.mjs';

// What version 1 of the app saved for a few made-up sets: 60 kg × 8, 62.5 kg × 6, 135 lbs × 10, 100 kg × 5
const OLD = { ...JSON.parse(readFileSync(new URL('../fixtures/old-saved-text.json', import.meta.url), 'utf8')), language_preference: 'en' };
const OLD_KEYS = Object.keys(OLD);
const oldPart = (storage) => Object.fromEntries(OLD_KEYS.map((key) => [key, storage[key]]));
const COMPLETED = 'aesthetic_recomp_completed_sets_v2';
const DETAILS = 'aesthetic_recomp_set_details_v2';
const file = (name, text) => {
  mkdirSync(SCRATCH, { recursive: true });
  const where = path.join(SCRATCH, name);
  writeFileSync(where, text);
  return where;
};
const weekIs = (page, text) => page.shows('.week-chip', text);

export default {
  'the first version\'s data is taken over; its own keys stay byte for byte': async ({ open }) => {
    const page = await open({ saved: OLD });
    await weekIs(page, 'Week 1 4 of 89 sets');
    const first = await page.storage();
    assert.deepEqual(oldPart(first), OLD);
    const data = JSON.parse(first[DATA_KEY]);
    assert.deepEqual(Object.keys(data.currentCycle.slots), ['incline-db-press', 'lat-pulldown', 'leg-press']);
    assert.deepEqual(data.bests['lat-pulldown'], { weight: '135', reps: '10', unit: 'lbs' });
    await page.day(1);
    await page.exercise('lat-pulldown');
    await page.shows('.ex-sets button', 'Set 1 61.2 × 10'); // 135 lbs, looked at in kg
    await page.log();
    const after = await page.storage();
    assert.deepEqual(oldPart(after), OLD);
    const { sets } = JSON.parse(after[DATA_KEY]).currentCycle.slots['lat-pulldown'];
    assert.equal(`${sets[0].weight} ${sets[0].unit}`, '135 lbs');
    assert.equal(sets[1].done, true);
  },

  'damaged data: what can be read is used, the exact old text is kept': async ({ open }) => {
    const damaged = { ...OLD, [COMPLETED]: '{"incline-db-press":[0,1],"lat-pulldown":"oops","leg-press":[0,"x"]}', [DETAILS]: '{"incline-db-press":{"0":{"setNumber":1,"weight":60,"reps":"8","unit":"kg"}' };
    const page = await open({ saved: damaged });
    await weekIs(page, 'Week 1 3 of 89 sets');
    const storage = await page.storage();
    assert.deepEqual(oldPart(storage), damaged);
    assert.equal(storage[`aesthetic_recomp_backup_${COMPLETED}_raw`], damaged[COMPLETED]);
    assert.equal(storage[`aesthetic_recomp_backup_${DETAILS}_raw`], damaged[DETAILS]);

    const cut = '{"schemaVersion":3,"currentCyc';
    const other = await open({ saved: { ...OLD, [DATA_KEY]: cut } });
    await weekIs(other, 'Week 1 4 of 89 sets');
    assert.equal((await other.storage())[`aesthetic_recomp_backup_${DATA_KEY}_raw`], cut);
    // The app says in the console what it left out
    for (const opened of [page, other]) opened.problems.length = 0;
  },

  'data that can\'t be read at all: says so, writes nothing, and a backup brings everything back': async ({ open }) => {
    const failOnce = `const real = Date.prototype.toISOString; let hasFailed = false;
      Date.prototype.toISOString = function () { if (!hasFailed && this.getTime() !== 0) { hasFailed = true; throw new RangeError('made up'); } return real.call(this); };`;
    const page = await open({ saved: OLD, before: failOnce });
    const before = await page.storage();
    await page.shows('[data-saving-off]', /^We couldn't read your saved workouts/);
    await page.exercise('lat-pulldown');
    await page.log();
    await page.skipRest();
    await page.shows('[data-log]', 'Log set 2'); // it still works, only for now
    await page.back();
    assert.deepEqual(await page.storage(), before);
    await page.menu('weeks');
    await page.shows('.is-screen .panel-body', /couldn't be read right now/);
    await page.back();
    await page.menu('data');
    assert.equal(await page.run(() => document.querySelector('[data-backup]').disabled), true);
    const backup = { app: 'aesthetic-recomp-backup', version: 1, schemaVersion: 3, exportedAt: new Date().toISOString(), data: sample() };
    await page.pickFile('input[type=file]', file('whole.json', JSON.stringify(backup)));
    await page.shows('.is-sheet .compare', /On this phone now Couldn't be read/);
    await page.tap('[data-restore-confirm]');
    await page.shows('[data-message]', 'Done! Your workouts were restored from the backup.');
    await page.back();
    await weekIs(page, 'Week 4 23 of 89 sets');
    assert.equal(await page.count('[data-saving-off]'), 0);
    await page.reload();
    await weekIs(page, 'Week 4 23 of 89 sets');
    assert.deepEqual(oldPart(await page.storage()), OLD);
    page.problems.length = 0;
  },

  'a full phone: the app goes on from memory and says when something can\'t be saved': async ({ open }) => {
    const before = "Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };";
    const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }), before });
    await page.exercise('lat-pulldown');
    await page.log();
    await page.skipRest();
    await page.shows('[data-log]', 'Log set 2');
    await page.tap('[data-details]');
    await page.tap('[data-note] button');
    await page.fill('[data-remark-input]', 'Seat 3');
    await page.tap('[data-remark-save]');
    await page.shows('.is-sheet [role=alert]', /^The change couldn't be saved on this phone/);
    assert.ok(page.problems.every((problem) => problem.includes('Could not save')), page.problems.join('\n'));
    page.problems.length = 0;
  },

  'a browser that blocks saving altogether: the app still opens and works': async ({ open }) => {
    const before = "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } });";
    const page = await open({ before });
    await page.exercise('lat-pulldown');
    await page.log();
    await page.skipRest();
    await page.shows('[data-log]', 'Log set 2');
    page.problems.length = 0;
  },

  'back up, change something, restore': async ({ open }) => {
    const start = sample();
    const page = await open({ data: start });
    await page.menu('data');
    await page.shows('.compare dd', /^4 weeks, 290 sets done$/);
    const saved = await page.download(() => page.tap('[data-backup]'));
    assert.match(saved.name, new RegExp(`${localDay(Date.now())}.*\\.json$`));
    await page.shows('[data-message]', /Look for it in your Downloads/);
    await page.back();
    await page.menu('reset');
    await page.tap('[data-reset=all]');
    await weekIs(page, 'Week 4 0 of 89 sets');

    await page.menu('data');
    await page.pickFile('input[type=file]', saved.file);
    await page.shows('.is-sheet .compare', /Backup file 4 weeks, 290 sets done.*On this phone now 4 weeks, 267 sets done/);
    await page.tap('.is-sheet .side-button'); // Cancel
    await page.gone('.is-sheet');
    await page.shows('.compare dd', '4 weeks, 267 sets done');
    await page.pickFile('input[type=file]', saved.file);
    await page.tap('[data-restore-confirm]');
    await page.shows('[data-message]', 'Done! Your workouts were restored from the backup.');
    const storage = await page.storage();
    assert.deepEqual(JSON.parse(storage[DATA_KEY]), start);
    assert.equal(Object.keys(storage).filter((key) => key.startsWith('aesthetic_recomp_backup_before_restore_')).length, 1, 'a safety copy of what was there');
    await page.back();
    await weekIs(page, 'Week 4 23 of 89 sets');
  },

  'a file that is no backup is refused, with the reason': async ({ open }) => {
    const start = sample();
    const page = await open({ data: start });
    await page.menu('data');
    for (const [name, text, reason] of [
      ['words.json', 'Hello', "This file can't be read as a backup."],
      ['other.json', '{"app":"something else"}', "This file isn't a backup from this app."],
      ['big.json', ' '.repeat(5 * 1024 * 1024 + 1), 'This file is too large (over 5 MB) to be a backup.'],
    ]) {
      await page.pickFile('input[type=file]', file(name, text));
      await page.shows('[data-message]', reason);
    }
    assert.deepEqual(await page.data(), start);
  },

  'closing the page right after a set keeps the set': async ({ open }) => {
    const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }) });
    await page.exercise('lat-pulldown');
    await page.log();
    await page.go(new URL('manifest.json', await page.run(() => window.location.href)).href);
    const slots = await page.run((key) => JSON.parse(localStorage.getItem(key)).currentCycle.slots, DATA_KEY);
    assert.equal(slots['lat-pulldown'].sets[0].done, true);
  },

  'two open tabs: one shows what the other saves, and never writes over it': async ({ open }) => {
    const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }) });
    // This one doesn't hear the news, like a tab the phone had put to sleep
    const deaf = await page.openTab({ before: "window.addEventListener('storage', (event) => event.stopImmediatePropagation());" });
    const other = await page.openTab();
    await page.front();
    await page.exercise('lat-pulldown');
    await page.log();
    await weekIs(other, 'Week 4 1 of 89 sets');

    await deaf.front();
    await deaf.exercise('incline-db-press');
    await deaf.log();
    await deaf.shows('[data-toast]', "Updated from another tab. Your last change here wasn't saved.");
    await deaf.tap('[data-toast] button');
    await deaf.gone('[data-toast]');
    assert.deepEqual(Object.keys((await page.data()).currentCycle.slots), ['lat-pulldown']);
    await deaf.close();
    await other.close();
  },

  'a week started in another tab is not started twice': async ({ open }) => {
    const page = await open({ data: sample() });
    const deaf = await page.openTab({ before: "window.addEventListener('storage', (event) => event.stopImmediatePropagation());" });
    for (const tab of [page, deaf]) {
      await tab.front();
      await tab.tap('.week-chip');
      await tab.tap('[data-new-week]');
      await tab.tap('[data-new-week-confirm]');
      await weekIs(tab, 'Week 5 0 of 89 sets');
    }
    await deaf.shows('[data-toast]', 'Updated from another tab: a new week was already started there.');
    assert.equal((await page.data()).archivedCycles.length, 4);
    await deaf.close();
  },
};
