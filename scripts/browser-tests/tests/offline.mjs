import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { offlineFiles, writeWorker } from '../../offline-plugin.mjs';
import { SCRATCH, sleep } from '../chrome.mjs';
import { sample } from '../fixtures/seed.mjs';
import { serve } from '../server.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

// These publish new versions and pull the plug, so each has a copy of the site and a server of its own
export const needsBuild = true;
const withSite = (test) => async ({ open, folder }) => {
  const own = mkdtempSync(path.join(SCRATCH, 'offline-'));
  cpSync(folder, own, { recursive: true });
  const site = await serve(own);
  // A new version has another title and, as every build, a script with another name. Gives back the old page.
  site.publish = (title) => {
    const file = path.join(own, 'index.html');
    const old = readFileSync(file, 'utf8');
    const [script] = old.match(/assets\/index-[^"]+\.js/);
    renameSync(path.join(own, script), path.join(own, `assets/index-${title}.js`));
    writeFileSync(file, old.replace(script, `assets/index-${title}.js`).replace(/<title>[^<]*/, `<title>${title}`));
    writeWorker(ROOT, own);
    return old;
  };
  try {
    const page = await open({ url: site.url, worker: true, data: sample(), before: PAGE });
    // The first visit keeps every file of the site
    await page.until(async (files) => navigator.serviceWorker.controller && (await (await caches.open('gym-app')).keys()).length === files, Object.keys(offlineFiles(own)).length);
    await test(page, site);
  } finally {
    await site.stop();
    rmSync(own, { recursive: true, force: true });
  }
};
// Counts how often the page loads; window.leave(hours) turns the screen off and on again
const PAGE = `(() => {
  sessionStorage.loads = Number(sessionStorage.loads ?? 0) + 1;
  const now = Date.now.bind(Date);
  let ahead = 0;
  let state = 'visible';
  Date.now = () => now() + ahead;
  Object.defineProperty(document, 'visibilityState', { get: () => state });
  const show = (next) => { state = next; document.dispatchEvent(new Event('visibilitychange')); };
  window.leave = (hours) => { show('hidden'); ahead += hours * 3_600_000; show('visible'); };
})();`;
const title = (page) => page.run(() => document.title);
const loads = (page) => page.run(() => Number(sessionStorage.loads));

export default {
  'opens and logs a set without signal': withSite(async (page, site) => {
    assert.equal(await loads(page), 1); // keeping the files does not reload the page
    await site.stop();
    await page.reload();
    const broken = await page.run(async () => {
      await document.fonts.ready;
      return {
        pictures: [...document.images].filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src),
        fonts: [...document.fonts].filter((font) => font.status === 'error').map((font) => font.family),
      };
    });
    assert.deepEqual(broken, { pictures: [], fonts: [] });
    await page.exercise('rdl');
    await page.log();
    await page.skipRest();
    await page.reload(); // still without signal
    assert.equal(Object.keys((await page.data()).currentCycle.slots.rdl.sets).length, 3);
  }),

  'a newer version takes over a page nobody has touched': withSite(async (page, site) => {
    site.publish('Newer');
    site.asked.length = 0;
    await page.go();
    await page.until(() => document.title === 'Newer');
    await page.ready();
    assert.equal(await loads(page), 3); // the first visit, this one, and once for the new version
    // Only what changed is fetched again
    assert.deepEqual([...new Set(site.asked)].sort(), ['/', '/assets/index-Newer.js', '/sw.js']);
    await page.reload();
    await sleep(500);
    assert.equal(await loads(page), 4);
  }),

  'a page in use keeps its version until the next time, or until it was away for long': withSite(async (page, site) => {
    const before = await title(page);
    const arrives = async (next) => {
      site.publish(next);
      await page.go();
      await page.tapAt({ x: 200, y: 400 });
      await page.until(async (wanted) => (await caches.match('/', { ignoreSearch: true }).then((kept) => kept.text())).includes(`<title>${wanted}`), next);
      await sleep(500);
    };
    await arrives('Second');
    assert.deepEqual([await title(page), await loads(page)], [before, 2]);
    await page.reload();
    assert.deepEqual([await title(page), await loads(page)], ['Second', 3]);
    await arrives('Third');
    await page.run(() => window.leave(0.5));
    await sleep(500);
    assert.equal(await title(page), 'Second');
    await page.run(() => window.leave(2));
    await page.until(() => document.title === 'Third');
  }),

  'the old page, sent once more right after a deploy, is not kept': withSite(async (page, site) => {
    const before = await title(page);
    site.stale.set('/', site.publish('Newer'));
    await page.go();
    await page.until(() => performance.now() > 2500);
    // The version before goes on, with everything it needs
    assert.equal(await title(page), before);
    await page.reload();
    assert.ok(await page.count('.row') > 0);
    // This time the right page came
    await page.until(() => document.title === 'Newer');
    await page.ready();
    assert.ok(await page.count('.row') > 0);
  }),
};
