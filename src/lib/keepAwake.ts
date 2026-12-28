// Keeps the phone's screen on during a workout: while an exercise or the rest is open, and for ten minutes after a
// set. A phone nobody has touched for ten minutes may sleep again, whatever is open.
export const AWAKE_MS = 10 * 60_000;

type ScreenLock = Pick<WakeLockSentinel, 'release' | 'released'>;

export interface KeepAwakeOptions {
  request: () => Promise<ScreenLock>; // fails on a low battery or while the page is hidden
  isVisible: () => boolean;
}

export interface KeepAwake {
  setOpen: (isOpen: boolean) => void; // an exercise or the rest is open
  setLogged: () => void;
  touched: () => void;
  visibilityChanged: () => void; // the browser drops the lock whenever the page is hidden
  stop: () => void;
}

export const createKeepAwake = ({ request, isVisible }: KeepAwakeOptions): KeepAwake => {
  let isOpen = false;
  let isAfterSet = false;
  let isTouched = false;
  let lock: ScreenLock | null = null;
  let isAsking = false;
  let setTimer: ReturnType<typeof setTimeout> | undefined;
  let touchTimer: ReturnType<typeof setTimeout> | undefined;

  const isWanted = () => isVisible() && isTouched && (isOpen || isAfterSet);
  const update = async () => {
    if (isAsking) return;
    if (isWanted() && (!lock || lock.released)) {
      isAsking = true;
      lock = await request().catch(() => null); // refused: the next touch asks again
      isAsking = false;
    }
    if (isWanted()) return;
    lock?.release().catch(() => undefined);
    lock = null;
  };
  const touched = () => {
    isTouched = true;
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => {
      isTouched = false;
      update();
    }, AWAKE_MS);
    update();
  };

  return {
    setOpen(next) {
      isOpen = next;
      update();
    },
    setLogged() {
      isAfterSet = true;
      clearTimeout(setTimer);
      setTimer = setTimeout(() => {
        isAfterSet = false;
        update();
      }, AWAKE_MS);
      touched();
    },
    touched,
    visibilityChanged: update,
    stop() {
      clearTimeout(setTimer);
      clearTimeout(touchTimer);
      isTouched = false;
      update();
    },
  };
};
