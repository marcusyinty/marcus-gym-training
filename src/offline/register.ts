// Starts the service worker (worker.js), which keeps the app on the phone. The page opens with the version kept there.
// A newer version is fetched behind it and shows at once if nobody has touched the page yet, otherwise the next time
// the page opens or comes back after a long time: a reload in the middle of a workout would lose the running rest.
const LONG_AWAY_MS = 60 * 60_000;

export const keepOffline = () => {
  const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined; // missing in some private windows
  if (!workers) return;

  let isInUse = false;
  const inUse = () => {
    isInUse = true;
  };
  window.addEventListener('pointerdown', inUse, { capture: true, passive: true });
  window.addEventListener('keydown', inUse, { capture: true });

  let isOutdated = false;
  const showNewVersion = () => {
    if (isInUse) isOutdated = true;
    else window.location.reload();
  };
  let hadWorker = Boolean(workers.controller); // not on the very first visit, when the page already is the newest
  workers.addEventListener('controllerchange', () => {
    const worker = workers.controller;
    const isNewVersion = hadWorker;
    hadWorker = true;
    if (!worker || !isNewVersion) return;
    // A reload before the worker is ready would show an empty page for a second
    if (worker.state === 'activated') showNewVersion();
    else worker.addEventListener('statechange', () => worker.state === 'activated' && showNewVersion());
  });

  const start = async () => {
    try {
      const registration = await workers.register('/sw.js');
      // An app on the home screen can stay open for days
      let hiddenSince = 0;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          hiddenSince = Date.now();
          return;
        }
        if (Date.now() - hiddenSince < LONG_AWAY_MS) return;
        isInUse = false;
        if (isOutdated) window.location.reload();
        else registration.update().catch(() => undefined); // no signal: the kept version goes on
      });
    } catch (error) {
      console.warn('The app could not be kept on this device for offline use.', error);
    }
  };
  // After the page has loaded, so keeping the pictures never slows down the first look
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};
