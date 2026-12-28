// One page of the app in a phone-sized window, used the way a person does: real touches on what is really on top.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCRATCH, sleep } from './chrome.mjs';

export const DATA_KEY = 'aesthetic_recomp_v3';
const CLIP = readFileSync(new URL('./fixtures/clip.webm', import.meta.url)); // three seconds of a test picture
const PICTURES = fileURLToPath(new URL('../../review-shots', import.meta.url));
const WAIT_MS = 12_000;

// Runs in every page before the app. Counts the animation frames that are asked for and notes when something scrolls,
// so a test can wait until everything has come to rest.
const HELPERS = `(() => {
  const ask = window.requestAnimationFrame.bind(window);
  window.nextFrame = () => new Promise((resolve) => ask(resolve)); // not counted
  window.lastMove = 0;
  window.framesAsked = 0;
  window.requestAnimationFrame = (callback) => {
    window.framesAsked += 1;
    window.lastMove = performance.now();
    return ask(callback);
  };
  // Until a scroll has run out, Chrome takes the next touch for more of it
  window.addEventListener('scroll', () => (window.lastMove = performance.now()), { capture: true, passive: true });
})();`;
const NO_WORKER = 'delete Navigator.prototype.serviceWorker;';

// The middle of an element once it stands still and nothing lies over it, else what is wrong
const findSpot = async (selector, nth, ms) => {
  const end = performance.now() + ms;
  let why = 'is not there';
  let before = '';
  let still = 0;
  while (performance.now() < end) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    await window.nextFrame(); // on a busy computer several looks can fall into one frame
    const element = [...document.querySelectorAll(selector)].filter((found) => !found.closest('[inert]')).at(nth);
    if (!element) continue;
    const box = element.getBoundingClientRect();
    const now = [box.x, box.y, box.width, box.height].map((value) => value.toFixed(1)).join();
    still = now === before ? still + 1 : 0;
    before = now;
    if (still < 2) {
      why = 'keeps moving';
      continue;
    }
    const spot = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const top = document.elementFromPoint(spot.x, spot.y);
    if (element.contains(top)) return spot;
    why = `lies under ${top ? `${top.tagName.toLowerCase()}.${top.getAttribute('class')}` : 'the edge'}`;
    // Further down in something that scrolls: there, as a finger would do it
    let scroller = element.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (!scroller) continue;
    const view = scroller.getBoundingClientRect();
    scroller.scrollTop += spot.y - view.top - view.height / 2;
  }
  return `${selector} (${nth}) ${why}`;
};

export const openPage = async (chrome, url, options = {}) => {
  const { width = 390, height = 760, touch = true, lang = 'en', mode = 'dark', unit = 'kg', data, saved = {}, reduced = false, insets = {}, video = false, before = '', worker = false } = options;
  const { browserContextId } = options.tabOf ?? (await chrome.send('Target.createBrowserContext', { disposeOnDetach: true }));
  // In a window of its own, also for a second tab: tabs in the background would not draw
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank', browserContextId, width, height, newWindow: true });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => chrome.send(method, params, sessionId);

  const answerWithClip = ({ requestId, request }) => {
    const [, first, last] = /bytes=(\d+)-(\d*)/.exec(request.headers.Range ?? 'bytes=0-');
    const end = last ? Number(last) : CLIP.length - 1;
    const headers = { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'content-range': `bytes ${first}-${end}/${CLIP.length}` };
    const responseHeaders = Object.entries(headers).map(([name, value]) => ({ name, value }));
    send('Fetch.fulfillRequest', { requestId, responseCode: 206, responseHeaders, body: CLIP.subarray(Number(first), end + 1).toString('base64') }).catch(() => {});
  };
  const problems = [];
  const requests = [];
  const stopListening = chrome.on(({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Fetch.requestPaused') answerWithClip(params);
    if (method === 'Network.requestWillBeSent') requests.push(`${params.request.url} ${params.request.postData ?? ''}`);
    if (method === 'Runtime.exceptionThrown') problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) problems.push(params.args.map((arg) => arg.value ?? arg.description).join(' '));
  });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  let lastTap = { x: -999, y: -999, time: 0 };
  const page = {
    browserContextId,
    problems,
    requests, // everything the page asked the network for: address and content
    send,
    // Runs a function in the page and returns its result
    run: (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`),
    // Waits until the function gives something true
    async until(fn, ...args) {
      const end = Date.now() + WAIT_MS;
      while (!(await evaluate(`Promise.resolve((${fn})(...${JSON.stringify(args)})).then(Boolean)`))) {
        if (Date.now() > end) throw new Error(`Never came true: ${fn} ${JSON.stringify(args)}`);
        await sleep(40);
      }
    },
    // Waits until nothing moves any more
    still: () =>
      page.until(() => performance.now() - window.lastMove > 120 && document.getAnimations().every((animation) => animation.playState !== 'running' || animation.effect.getTiming().iterations === Infinity)),

    // What can be reached right now: layers that are covered or closed are left out
    texts: (selector) => page.run((wanted) => [...document.querySelectorAll(wanted)].filter((found) => !found.closest('[inert]')).map((found) => found.innerText.replace(/\s+/g, ' ').trim()), selector),
    text: async (selector) => (await page.texts(selector))[0] ?? null,
    count: async (selector) => (await page.texts(selector)).length,
    // Waits until the first match shows this text (or matches this pattern)
    async shows(selector, expected) {
      const end = Date.now() + WAIT_MS;
      const fits = (text) => text !== null && (expected instanceof RegExp ? expected.test(text) : text === expected);
      let text;
      do {
        text = await page.text(selector);
        if (fits(text)) return text;
        await sleep(40);
      } while (Date.now() < end);
      throw new Error(`${selector} shows ${JSON.stringify(text)}, not ${expected instanceof RegExp ? expected : JSON.stringify(expected)}`);
    },
    gone: (selector) => page.until((wanted) => ![...document.querySelectorAll(wanted)].some((found) => !found.closest('[inert]')), selector),

    // ---- fingers and keys
    async spot(selector, nth = 0, ms = WAIT_MS) {
      const spot = await page.run(findSpot, selector, nth, ms);
      if (typeof spot === 'string') throw new Error(spot);
      return spot;
    },
    async touch(type, point) {
      await send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    },
    // The app takes two quick taps at one spot for one, so this waits as long as a person needs to look
    async tap(selector, nth = 0) {
      const point = await page.spot(selector, nth);
      if (Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 60) await sleep(lastTap.time + 1100 - Date.now());
      await page.tapAt(point);
    },
    async tapAt(point) {
      if (touch) {
        await page.touch('touchStart', point);
        await page.touch('touchEnd');
      } else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      lastTap = { ...point, time: Date.now() };
    },
    // A finger from one point to another; it lets go while still moving unless it rests at the end
    async swipe(from, to, { steps = 10, rest = 0 } = {}) {
      await page.touch('touchStart', from);
      for (let i = 1; i <= steps; i++) {
        await sleep(12);
        await page.touch('touchMove', { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
      }
      await sleep(rest);
      await page.touch('touchEnd');
    },
    async key(key) {
      const text = key.length === 1 ? key : undefined;
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, text });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key });
    },
    // Replaces the text of a field
    async fill(selector, text) {
      await page.tap(selector);
      await page.run((wanted) => [...document.querySelectorAll(wanted)].find((found) => !found.closest('[inert]')).select(), selector);
      if (text === '') await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
      else await send('Input.insertText', { text });
    },
    // A date field has its own keyboard: its value is set as the phone's picker does
    pickDate: (selector, day) =>
      page.run(
        (wanted, value) => {
          const field = document.querySelector(wanted);
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, value);
          field.dispatchEvent(new Event('input', { bubbles: true }));
        },
        selector,
        day
      ),
    async pickFile(selector, file) {
      const { result } = await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` });
      await send('DOM.setFileInputFiles', { files: [file], objectId: result.objectId });
    },
    // The file the action downloads: its name and where it is
    async download(action) {
      const folder = path.join(SCRATCH, 'downloads', targetId);
      mkdirSync(folder, { recursive: true });
      await chrome.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', browserContextId, downloadPath: folder, eventsEnabled: true });
      let stop;
      const done = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Nothing was downloaded')), WAIT_MS);
        const names = {};
        stop = chrome.on(({ method, params }) => {
          if (method === 'Browser.downloadWillBegin' && params.frameId === targetId) names[params.guid] = params.suggestedFilename;
          if (method !== 'Browser.downloadProgress' || params.state !== 'completed' || !names[params.guid]) return;
          clearTimeout(timer);
          resolve({ name: names[params.guid], file: path.join(folder, params.guid) });
        });
      });
      try {
        await action();
        return await done;
      } finally {
        stop();
      }
    },
    // For looking at: review-shots/<name>.png
    async picture(name) {
      const { data: image } = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(PICTURES, `${name}.png`);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(image, 'base64'));
    },

    // ---- the browser around it
    async go(to = url) {
      await send('Page.navigate', { url: to });
      await page.until(() => document.readyState === 'complete');
    },
    async reload() {
      await page.still(); // a step back in the history that is still on its way would stop the reload
      await page.run(() => void (window.isOld = true));
      await send('Page.reload');
      await page.until(() => !window.isOld && document.readyState === 'complete');
      await page.ready();
    },
    // The app adds its step to the history a moment after a layer opens: no person is faster than that
    async back() {
      await sleep(60);
      await page.run(() => window.history.back());
    },
    // The day pages have rolled in
    async ready() {
      await page.until(() => document.querySelector('.row'));
      await sleep(450);
      await page.still();
    },
    openTab: (more = {}) => openPage(chrome, url, { ...options, ...more, data: undefined, saved: {}, isSeeded: true, tabOf: page }),
    front: () => send('Page.bringToFront'),
    async close() {
      stopListening();
      if (options.tabOf) await chrome.send('Target.closeTarget', { targetId });
      else await chrome.send('Target.disposeBrowserContext', { browserContextId });
    },

    // ---- what is saved; what still waits for its moment is saved now, as when the page is closed
    storage: () =>
      page.run(() => {
        window.dispatchEvent(new Event('pagehide'));
        return Object.fromEntries(Object.keys(localStorage).sort().map((key) => [key, localStorage.getItem(key)]));
      }),
    data: async () => JSON.parse((await page.storage())[DATA_KEY] ?? 'null'),

    // ---- ways through the app
    async day(number) {
      await page.tap('.rack button', number - 1);
      await page.until((index) => document.querySelectorAll('.rack button')[index].getAttribute('aria-current') === 'page', number - 1);
      await page.still();
    },
    async exercise(slot) {
      await page.tap(`.row[data-slot="${slot}"]`);
      await page.spot('[data-log]');
    },
    async log() {
      await page.spot('[data-log]');
      await sleep(850); // it does not answer at once after the rest or the keypad has gone
      await page.tap('[data-log]');
    },
    // The numbers on the panel once they have arrived: "60 × 8", or "Body weight × 12"
    async numbers() {
      await page.still();
      const [weight, reps, labels] = await page.run(() => [
        document.querySelector('.bar-number').textContent,
        document.querySelector('.reps-roll').firstElementChild.textContent,
        ['.bar-number', '.reps-number'].map((selector) => document.querySelector(selector).getAttribute('aria-label')),
      ]);
      // A screen reader has to hear the same
      if (!labels[0].startsWith(weight) || !labels[1].startsWith(reps)) throw new Error(`${weight} × ${reps} is called ${labels.join(' and ')}`);
      return `${weight} × ${reps}`;
    },
    async skipRest() {
      await page.tap('[data-skip]');
      await page.until(() => document.querySelector('.rest').dataset.rest === 'none');
    },
    async menu(target) {
      await page.tap('.home-top .round', 1);
      await page.tap(`[data-go=${target}]`);
      await page.spot(target === 'reset' ? '[data-reset]' : '.is-screen .round');
      await page.still();
    },
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  // The exercise videos come from another site: the pictures under them are enough here, or one small clip for all
  if (video) await send('Fetch.enable', { patterns: [{ urlPattern: '*res.cloudinary.com*' }] });
  else await send('Network.setBlockedURLs', { urls: ['*res.cloudinary.com*'] });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: touch });
  await send('Emulation.setSafeAreaInsetsOverride', { insets });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
  if (!options.isSeeded) {
    // A page of the same site without the app, to fill the storage before the app first runs
    await page.go(new URL('manifest.json', url).href);
    await page.run(
      (items) => {
        for (const [key, value] of Object.entries(items)) if (value !== null) localStorage.setItem(key, value);
      },
      { language_preference: lang, aesthetic_recomp_mode_v1: mode, aesthetic_recomp_unit_v1: unit, ...(data && { [DATA_KEY]: JSON.stringify(data) }), ...saved }
    );
  }
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `${HELPERS}${worker ? '' : NO_WORKER}${before}` });
  await page.go();
  if (!options.isBare) await page.ready();
  return page;
};
