import assert from 'node:assert/strict';
import { sample } from '../fixtures/seed.mjs';

// window.ahead moves the clock; window.sleep() turns the screen off and on; long waits are cut short
const CLOCK = `(() => {
  const now = Date.now.bind(Date);
  window.ahead = 0;
  Date.now = () => now() + window.ahead;
  const later = window.setTimeout.bind(window);
  window.setTimeout = (act, ms, ...rest) => later(act, ms >= 5000 ? ms / 20 : ms, ...rest);
  window.beeps = 0;
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...when) { window.beeps += 1; return start.apply(this, when); };
  window.isAsleep = false;
  Object.defineProperty(document, 'visibilityState', { get: () => (window.isAsleep ? 'hidden' : 'visible') });
  window.sleep = (isAsleep) => { window.isAsleep = isAsleep; document.dispatchEvent(new Event('visibilitychange')); };
})();`;
const place = (page) => page.run(() => document.querySelector('.rest').dataset.rest);
const isIn = (page, wanted) => page.until((name) => document.querySelector('.rest').dataset.rest === name, wanted);
const secondsLeft = async (page) => {
  const [minutes, seconds] = (await page.text('.rest-time')).split(':').map(Number);
  return minutes * 60 + seconds;
};
const forward = (page, seconds) => page.run((ms) => void (window.ahead += ms), seconds * 1000);
const untilOver = async (page) => forward(page, (await secondsLeft(page)) - 0.2); // a late alert would be silent
const near = (value, wanted, what) => assert.ok(Math.abs(value - wanted) <= 3, `${what}: ${value}, not about ${wanted}`);
const afterFirstSet = async (open, options = {}) => {
  const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }), before: CLOCK, ...options });
  await page.exercise('lat-pulldown');
  await page.log();
  await isIn(page, 'full');
  await page.spot('[data-skip]');
  return page;
};

export default {
  'counts down by the clock; more time; skip': async ({ open }) => {
    const page = await afterFirstSet(open);
    near(await secondsLeft(page), 120, 'two minutes for 8 to 10 reps');
    await page.shows('.rest-words p:last-child', 'Next: set 2 of 3, 55 kg × 9');
    await forward(page, 60);
    await page.until(() => /^0:5\d$|^1:00$/.test(document.querySelector('.rest-time').textContent));
    await page.tap('.rest-bottom > button', 0);
    await page.until(() => /^1:1\d$/.test(document.querySelector('.rest-time').textContent));
    await page.skipRest();
    await page.shows('[data-log]', 'Log set 2');
  },

  'put away it is a pill; the next set can be logged under it; it says when time is up and leaves': async ({ open }) => {
    const page = await afterFirstSet(open);
    await page.tap('.rest-top button', 0);
    await isIn(page, 'away');
    assert.match(await page.text('.rest-small'), /^(2:00|1:5\d)/);
    await page.tap('.rest-pill');
    await isIn(page, 'full');
    await page.back(); // the phone's back gesture puts it away too
    await isIn(page, 'away');
    await page.shows('[data-log]', 'Log set 2');
    await untilOver(page);
    await isIn(page, 'over');
    await page.shows('.rest [aria-live]', 'Rest over - next set!');
    assert.equal(await page.run(() => window.beeps), 1);
    await isIn(page, 'none');
    await page.log();
    await page.spot('[data-skip]');
    near(await secondsLeft(page), 120, 'a new rest starts full');
  },

  'a rest that ended while the phone slept: over at once, no late beep': async ({ open }) => {
    const page = await afterFirstSet(open);
    await page.run(() => window.sleep(true));
    await forward(page, 300);
    await page.run(() => new Promise((resolve) => setTimeout(resolve, 600)));
    assert.equal(await place(page), 'full');
    await page.run(() => window.sleep(false));
    await isIn(page, 'over');
    assert.equal(await page.run(() => window.beeps), 0);
    await page.tap('.rest-pill');
    await isIn(page, 'none');
  },

  'a tap on its way to "Skip rest" when the time is up logs nothing': async ({ open }) => {
    for (const late of [40, 350]) {
      const page = await afterFirstSet(open);
      const spot = await page.spot('[data-skip]');
      await untilOver(page);
      await isIn(page, 'over');
      await page.run((ms) => new Promise((resolve) => setTimeout(resolve, ms)), late);
      await page.tapAt(spot);
      await page.shows('[data-log]', 'Log set 2');
      assert.equal(Object.keys((await page.data()).currentCycle.slots['lat-pulldown'].sets).length, 1);
    }
  },

  'with less motion the video goes on after the rest': async ({ open }) => {
    const plays = 'window.plays = 0; HTMLMediaElement.prototype.play = function () { window.plays += 1; return Promise.resolve(); };';
    const page = await afterFirstSet(open, { reduced: true, before: CLOCK + plays });
    const before = await page.run(() => window.plays);
    await page.skipRest();
    await page.until((count) => window.plays > count, before);
  },

  'the sound can be turned off, and stays off': async ({ open }) => {
    const page = await afterFirstSet(open);
    await page.tap('.rest-top button', 1);
    await page.until(() => document.querySelectorAll('.rest-top button')[1].getAttribute('aria-pressed') === 'false');
    await untilOver(page);
    await isIn(page, 'over');
    assert.equal(await page.run(() => window.beeps), 0);
    assert.equal((await page.storage()).aesthetic_recomp_rest_sound_v1, 'off');
  },

  'dragging the liquid changes the time': async ({ open }) => {
    const page = await afterFirstSet(open);
    await page.swipe({ x: 60, y: 200 }, { x: 64, y: 390 }, { rest: 120 }); // a quarter of the height
    near(await secondsLeft(page), 90, 'a quarter less');
    await page.swipe({ x: 60, y: 400 }, { x: 64, y: 40 }, { rest: 120 });
    near(await secondsLeft(page), 120, 'never more than a full tank');
    assert.equal(await place(page), 'full');
  },

  'asks how the set felt': async ({ open }) => {
    const page = await afterFirstSet(open);
    await page.shows('.rest-feel p', 'How did set 1 feel?');
    await page.tap('.rest-feel button[data-tag=max]');
    await page.until(() => document.querySelector('.rest-feel button[data-tag=max]').getAttribute('aria-pressed') === 'true');
    assert.equal((await page.data()).currentCycle.slots['lat-pulldown'].sets[0].tag, 'max');
    await page.skipRest();
    await page.shows('.ex-sets button', 'Set 1Max 55 × 9');
  },

  'a new best is called out, once': async ({ open }) => {
    const page = await open({ data: sample({ done: [0, 0, 0, 0, 0] }), before: CLOCK });
    await page.exercise('lat-pulldown');
    await page.run(() => document.querySelector('.ruler').focus());
    await page.key('ArrowRight');
    await page.log();
    await page.shows('.rest-best', 'New best');
    assert.match(await page.text('.rest [aria-live]'), /^New best\. Rest started: 02:00$/);
    await page.skipRest();
    await page.log(); // the same again is no news
    await page.shows('.rest-title', 'Rest');
    const data = await page.data();
    assert.deepEqual(data.bests['lat-pulldown'], { weight: '57.5', reps: '9', unit: 'kg' });
  },
};
