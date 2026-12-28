import assert from 'node:assert/strict';
import { sleep } from '../chrome.mjs';
import { sample } from '../fixtures/seed.mjs';

const dayShown = (page) => page.run(() => [...document.querySelectorAll('.rack button')].findIndex((plate) => plate.getAttribute('aria-current') === 'page') + 1);
const mode = (page) => page.run(() => document.documentElement.dataset.mode);

export default {
  'opens on the day being trained; swipes and the rack move on': async ({ open }) => {
    const page = await open({ data: sample() });
    const swipe = async (from, to) => {
      await page.swipe({ x: from, y: 420 }, { x: to, y: 424 });
      await page.still();
    };
    assert.equal(await dayShown(page), 2);
    await swipe(310, 80);
    assert.equal(await dayShown(page), 3);
    await swipe(80, 310);
    await swipe(80, 310);
    assert.equal(await dayShown(page), 1);
    await swipe(80, 310);
    assert.equal(await dayShown(page), 1, 'there is nothing before day 1');
    await page.day(5);
    await swipe(310, 80);
    assert.equal(await dayShown(page), 5, 'there is nothing after day 5');
  },

  'a tap counts from the first moment on': async ({ open }) => {
    const page = await open({ data: sample(), isBare: true });
    // The first page is still rolling in
    const [x, y] = await page.run(async () => {
      while (!document.querySelectorAll('.rack button')[3]) await window.nextFrame();
      const { x, y, width, height } = document.querySelectorAll('.rack button')[3].getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    });
    await page.tapAt({ x, y });
    await sleep(1200);
    assert.equal(await dayShown(page), 4);
    // Also while the other mode spreads over the screen
    await page.tap('.home-top .round', 0);
    await sleep(120);
    await page.touch('touchStart', { x: 60, y: 30 });
    await sleep(60);
    await page.touch('touchEnd');
    await page.shows('.is-screen h2', 'Week 4');
  },

  'the list scrolls up and down without turning the page': async ({ open }) => {
    const page = await open({ data: sample(), height: 600 });
    await page.swipe({ x: 200, y: 480 }, { x: 206, y: 250 }, { rest: 80 });
    await page.until(() => document.querySelector('.day:not([inert]) .day-list').scrollTop > 100);
    assert.equal(await dayShown(page), 2);
  },

  'the list shows what is done, what comes next and what it was last time': async ({ open }) => {
    const page = await open({ data: sample() });
    assert.equal(await page.text('.week-chip'), 'Week 4 23 of 89 sets');
    const rows = await page.texts('.row');
    assert.equal(rows.length, 5);
    assert.match(rows[0], /Leg Press.*Done, top set 140 kg × 10/i);
    assert.match(rows[1], /2 of 3 sets done/);
    assert.match(rows[2], /3 sets of 8–10 a leg, last 20 kg/);
  },

  'opening the app writes no training data': async ({ open }) => {
    const page = await open();
    assert.equal(await dayShown(page), 1);
    assert.equal(await page.text('.week-chip'), 'Week 1 0 of 89 sets');
    const { aesthetic_recomp_v3: saved } = await page.storage();
    assert.equal(saved, undefined);
  },

  'dark and light: one tap, saved, and right from the first frame': async ({ open }) => {
    const before = "document.addEventListener('DOMContentLoaded', () => { window.firstMode = document.documentElement.dataset.mode; }, { once: true });";
    const page = await open({ data: sample(), before });
    assert.equal(await mode(page), 'dark');
    await page.tap('.home-top .round');
    await page.until(() => document.documentElement.dataset.mode === 'light');
    assert.equal((await page.storage()).aesthetic_recomp_mode_v1, 'light');
    const color = await page.run(() => document.querySelector('meta[name=theme-color]').content);
    await page.reload();
    assert.equal(await page.run(() => window.firstMode), 'light', 'set before the app itself runs');
    assert.equal(await page.run(() => document.querySelector('meta[name=theme-color]').content), color);
    await page.tap('.home-top .round');
    await page.until(() => document.documentElement.dataset.mode === 'dark');
  },

  'English and 中文': async ({ open }) => {
    const page = await open({ data: sample() });
    await page.tap('.home-top .round', 1);
    await page.tap('.menu-settings button', 1);
    await page.shows('.panel h2', '菜单');
    assert.equal(await page.run(() => document.documentElement.lang), 'zh');
    await page.tap('.panel .round');
    await page.shows('.week-chip', '第 4 周 23 / 89 组');
    await page.reload();
    await page.shows('.week-chip', '第 4 周 23 / 89 组');
    assert.equal((await page.storage()).language_preference, 'zh');
  },

  'kg and lbs: everything is shown in one unit, nothing saved changes': async ({ open }) => {
    const page = await open({ data: sample() });
    const before = (await page.storage()).aesthetic_recomp_v3;
    await page.tap('.home-top .round', 1);
    await page.tap('.menu-settings button', 3);
    await page.tap('.panel .round');
    await page.shows('.row', /top set 308\.6 lbs × 10/);
    await page.reload();
    await page.shows('.row', /top set 308\.6 lbs × 10/);
    assert.equal((await page.storage()).aesthetic_recomp_v3, before);
  },
};
