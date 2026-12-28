// Dark (black rubber and chalk) or light (pale concrete and black). The choice sits on <html data-mode>, where
// the colours in index.css follow it; index.html sets it before the first paint.
import { flushSync } from 'react-dom';
import { isMotionReduced } from '../motion/spring';
import type { StoredItem } from './storage';

export type Mode = 'dark' | 'light';

export const modeItem: StoredItem<Mode> = {
  key: 'aesthetic_recomp_mode_v1',
  fallback: 'dark',
  parse: (raw) => ({ value: raw === 'light' ? 'light' : 'dark', dropped: raw !== 'light' && raw !== 'dark' }),
  serialize: (mode) => mode,
};

const FLOOR: Record<Mode, string> = { dark: '#1c1b1d', light: '#cecbc5' };

export const showMode = (mode: Mode) => {
  document.documentElement.dataset.mode = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FLOOR[mode]);
};

// Runs `change` (which must end with the new mode on the page) and lets it spread as a circle from `from`
export const spreadMode = (change: () => void, from: Element | null) => {
  if (!from || isMotionReduced() || !document.startViewTransition) {
    change();
    return;
  }
  const { left, top, width, height } = from.getBoundingClientRect();
  const at = `${left + width / 2}px ${top + height / 2}px`;
  const spreading = document.startViewTransition(() => flushSync(change));
  spreading.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${at})`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${at})`] },
        { duration: 650, easing: 'cubic-bezier(.35,0,.15,1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {
      // the switch itself has happened, only the circle is missing
    });
  // Until it is done the page can't be touched. So a finger ends it at once, and its tap arrives.
  const stop = () => spreading.skipTransition();
  window.addEventListener('pointerdown', stop, { capture: true });
  spreading.finished.finally(() => window.removeEventListener('pointerdown', stop, { capture: true })).catch(() => {});
};
