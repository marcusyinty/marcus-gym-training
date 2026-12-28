import assert from 'node:assert/strict';
import { sample, SETS } from '../fixtures/seed.mjs';

// What is wrong with what can be seen and reached right now. `insets` are the edges under the camera and the home bar.
const findFaults = (insets) => {
  const faults = new Set();
  const room = { left: insets.left ?? 0, right: innerWidth - (insets.right ?? 0), top: insets.top ?? 0, bottom: innerHeight - (insets.bottom ?? 0) };
  // Drawings, and second copies that lie exactly over the first
  const isExtra = (element) => element.closest('.plate, .ruler-strip, .rest-wet, .sr-only') || (element.matches('.bar-number') && document.querySelector('.bar-typing'));
  const isSeen = (element) => !element.closest('[inert]') && !isExtra(element) && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const nameOf = (element) => `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''} "${(element.innerText || element.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  if (document.scrollingElement.scrollWidth > innerWidth) faults.add('the page scrolls sideways');
  // The part of a box that nothing around it cuts off
  const visiblePart = (box, element) => {
    let { left, right, top, bottom } = box;
    for (let around = element; around; around = around.parentElement) {
      if (getComputedStyle(around).overflow === 'visible') continue;
      const edge = around.getBoundingClientRect();
      [left, right, top, bottom] = [Math.max(left, edge.left), Math.min(right, edge.right), Math.max(top, edge.top), Math.min(bottom, edge.bottom)];
    }
    return { left, right, top, bottom, height: bottom - top };
  };
  const canScroll = (element) => {
    for (let around = element; around; around = around.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(around).overflowY) && around.scrollHeight > around.clientHeight) return true;
    }
    return false;
  };
  const isOut = (box, element) => box.left < room.left - 0.5 || box.right > room.right + 0.5 || ((box.top < room.top - 0.5 || box.bottom > room.bottom + 0.5) && !canScroll(element));
  const texts = [];
  for (const element of document.querySelectorAll('body *')) {
    if (!isSeen(element)) continue;
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const style = getComputedStyle(element);
    if (element.matches('button, a, input, textarea, [role=slider]')) {
      if (Math.min(box.width, box.height) < 43.9) faults.add(`${nameOf(element)} is only ${box.width.toFixed(0)} × ${box.height.toFixed(0)}`);
      if (isOut(box, element)) faults.add(`${nameOf(element)} sticks out of the screen`);
    }
    if (element.matches('input, textarea') && parseFloat(style.fontSize) < 16) faults.add(`${nameOf(element)}: ${style.fontSize} makes an iPhone zoom in`);
    if (element.matches('button') && element.scrollWidth > element.clientWidth + 1) faults.add(`${nameOf(element)}: its text sticks out`);
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || node.textContent.trim() === '') continue;
      const size = parseFloat(style.fontSize) * (element.getScreenCTM?.().a ?? 1);
      if (size < 12) faults.add(`${nameOf(element)}: ${size.toFixed(1)}px is too small to read`);
      if (['hidden', 'clip'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1) faults.add(`${nameOf(element)} is cut off`);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) {
        if (isOut(line, element)) faults.add(`${nameOf(element)} sticks out of the screen`);
        // Without the empty strips over and under the letters
        const part = visiblePart({ left: line.left, right: line.right, top: line.top + size * 0.18, bottom: line.bottom - size * 0.18 }, element);
        if (part.height > 2) texts.push({ element, line: part });
      }
    }
  }
  // Words on top of other words
  const overlap = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / Math.min(a.height, b.height) - 0.2);
  texts.forEach((one, index) => {
    for (const other of texts.slice(index + 1)) {
      // What scrolls passes under the footer and the rack
      const isUnder = [one, other].filter(({ element }) => element.closest('.panel-foot, .rack')).length === 1;
      if (one.element !== other.element && !isUnder && overlap(one.line, other.line) > 0) faults.add(`${nameOf(one.element)} and ${nameOf(other.element)} lie on top of each other`);
    }
  });
  return [...faults];
};

// Through every screen; `look` is called on each
const visit = async (page, insets, look) => {
  for (const day of [1, 2, 3, 4, 5]) {
    await page.day(day);
    await look(`day-${day}`);
  }
  await page.day(1);
  await page.exercise('incline-db-press');
  await page.still();
  await look('exercise');
  await page.run(() => document.querySelector('.ex video').requestVideoFrameCallback(() => (window.hasPicture = true)));
  await page.until(() => window.hasPicture);
  await page.tapAt({ x: (await page.run(() => document.querySelector('.ex').getBoundingClientRect().left)) + 150, y: (insets.top ?? 0) + 100 });
  await page.tap('.ex-player button'); // while it plays, its line moves
  await page.still();
  await look('picture');
  await page.back();
  await page.spot('[data-log]');
  await page.tap('.bar-number');
  await page.still();
  await look('keypad');
  await page.back();
  for (const [button, name] of [['[data-details]', 'details'], ['[data-swap]', 'swap'], ['.ex-note', 'note']]) {
    await page.tap(button);
    await page.still();
    await look(name);
    await page.back();
    await page.gone('.is-sheet');
  }
  await page.tap('.ex-sets button', 0);
  await page.still();
  await look('exercise-done');
  await page.tap('.ex-sets button', 1);
  await page.log();
  await page.spot('[data-skip]');
  await look('rest');
  await page.back();
  await page.until(() => document.querySelector('.rest').dataset.rest === 'away');
  await page.tap('.ex-buttons button', 0);
  await page.until(() => document.querySelector('.home').style.transform === '');
  await look('pill');
  await page.tap('.rest-pill');
  await page.skipRest();
  await page.still();
  await page.tap('.home-top .round', 1);
  await page.still();
  await look('menu');
  await page.back();
  await page.gone('.is-sheet');
  for (const target of ['reset', 'report', 'weeks', 'data', 'about', 'body']) {
    await page.menu(target);
    await look(target);
    if (target === 'weeks') {
      await page.tap('[data-past-week="2"]');
      await page.still();
      await look('past-week');
      await page.back();
      await page.gone('.is-report');
    }
    if (target === 'report') {
      await page.tap('[data-new-week]');
      await page.still();
      await look('new-week');
      await page.back();
      await page.gone('.is-sheet');
    }
    if (target === 'body') {
      for (const [button, name] of [['[data-body-add]', 'entry'], ['[data-body-height]', 'height']]) {
        await page.tap(button);
        await page.still();
        await look(name);
        await page.back();
        await page.gone('.is-sheet');
      }
    }
    await page.back();
    await page.gone('.panel');
  }
  await page.day(2);
  await page.exercise('standing-calf-raises');
  await page.log();
  await page.until(() => document.querySelector('.finish-number')?.textContent === '15');
  await look('finish');
};

const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [820, 1180],
  [1280, 800],
  [740, 360], // a phone on its side
  [640, 300], // and with the browser's bars
  [393, 852, { top: 59, bottom: 34 }], // opened from the home screen of a phone with a notch
  [852, 393, { left: 59, right: 59, bottom: 21 }],
];

export default Object.fromEntries(
  SIZES.flatMap(([width, height, insets = {}], index) =>
    ['en', 'zh'].map((lang, second) => {
      const mode = (index + second) % 2 === 0 ? 'dark' : 'light';
      const run = async ({ open }) => {
        // Without motion every screen is in place at once
        const page = await open({ width, height, insets, lang, mode, reduced: true, video: true, unit: second ? 'lbs' : 'kg', data: sample({ done: [1, SETS[1] - 1, 0, 0, 0] }) });
        const faults = [];
        await visit(page, insets, async (name) => {
          faults.push(...(await page.run(findFaults, insets)).map((fault) => `${name}: ${fault}`));
          await page.picture(`${width}-${lang}-${mode}/${name}`);
        });
        assert.deepEqual(faults, []);
      };
      return [`${width} × ${height}, ${lang === 'en' ? 'English' : '中文'}, ${mode}`, run];
    })
  )
);
