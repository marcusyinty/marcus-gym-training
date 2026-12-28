// The service worker: keeps the whole app on the phone, so it opens at once and without signal. Videos are too big
// for that and still come from the network. The build writes `const FILES = {...}` in front of this file (see
// scripts/offline-plugin.mjs): the path of every file of this version with a mark of its content.
const STORE = 'gym-app';
const keyOf = (path) => new URL(`${path}?${FILES[path]}`, self.location.origin).href;

// Seconds after a deploy the page of the version before can still arrive once. Its script is gone by then: kept, it
// would open empty for good.
const isThisVersion = async (page) => {
  const html = await page.text();
  return Object.keys(FILES).some((path) => path.endsWith('.js') && html.includes(path));
};

const keepAll = async () => {
  const store = await caches.open(STORE);
  await Promise.all(
    Object.keys(FILES).map(async (path) => {
      if (await store.match(keyOf(path))) return; // the version before had the same file
      const response = await fetch(path, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`${path} gave ${response.status}`);
      if (path === '/' && !(await isThisVersion(response.clone()))) throw new Error('The page is from another version');
      await store.put(keyOf(path), response);
    })
  );
  // Take over from the version before; src/offline/register.ts decides when the page reloads
  await self.skipWaiting();
};

const dropOld = async () => {
  const store = await caches.open(STORE);
  const wanted = new Set(Object.keys(FILES).map(keyOf));
  for (const { url } of await store.keys()) if (!wanted.has(url)) await store.delete(url);
  await self.clients.claim();
};

self.addEventListener('install', (event) => event.waitUntil(keepAll()));
self.addEventListener('activate', (event) => event.waitUntil(dropOld()));
self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  const { origin, pathname } = new URL(url);
  if (method !== 'GET' || origin !== self.location.origin || !Object.hasOwn(FILES, pathname)) return;
  event.respondWith(caches.match(keyOf(pathname)).then((kept) => kept ?? fetch(event.request)));
});
