import { useEffect, useRef } from 'react';
import { createKeepAwake, KeepAwake } from '../lib/keepAwake';

// Keeps the phone's screen on during a workout (see lib/keepAwake.ts). Returns what to call after each logged set.
export const useKeepAwake = (isOpen: boolean) => {
  const ref = useRef<KeepAwake>(null);
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    const keepAwake = createKeepAwake({
      request: () => navigator.wakeLock.request('screen'),
      isVisible: () => document.visibilityState === 'visible',
    });
    ref.current = keepAwake;
    window.addEventListener('pointerdown', keepAwake.touched, { capture: true, passive: true });
    document.addEventListener('visibilitychange', keepAwake.visibilityChanged);
    return () => {
      window.removeEventListener('pointerdown', keepAwake.touched, { capture: true });
      document.removeEventListener('visibilitychange', keepAwake.visibilityChanged);
      keepAwake.stop();
      ref.current = null;
    };
  }, []);
  useEffect(() => ref.current?.setOpen(isOpen), [isOpen]);
  return () => ref.current?.setLogged();
};
