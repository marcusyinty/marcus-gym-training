// A sheet from below or a whole screen. Both slide up on a spring, follow the finger when pulled down, and can be
// turned around at any moment.
import { pullDown } from '../../motion/drag';
import { clamp, spring } from '../../motion/spring';

export interface PanelStage {
  open: () => void;
  close: () => void;
  destroy: () => void;
}

interface Events {
  onMove: (amount: number) => void; // 0 closed to 1 open
  onPull: () => void; // pulled down far enough: close it
  onClosed: () => void;
}

const PULL_SPEED = 600; // px per second
const PULL_FAR = 0.3;
const RISERS = 12;

export const createPanelStage = (root: HTMLElement, isScreen: boolean, events: Events): PanelStage => {
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const card = one('.panel-card');
  const scrim = one('.panel-scrim');
  let risers: HTMLElement[] = []; // the first few parts arrive one after the other
  let height = 1;
  let thrown = 0;

  const slide = spring(
    0,
    (x) => {
      const shut = 1 - x;
      card.style.transform = x === 1 ? 'none' : `translate3d(0,${(shut * height).toFixed(1)}px,0)`;
      if (isScreen) card.style.borderRadius = `${(34 * clamp(shut * 6)).toFixed(1)}px`;
      scrim.style.opacity = String(clamp(x));
      risers.forEach((riser, i) => {
        riser.style.transform = x >= 1 ? '' : `translate3d(0,${(shut * (20 + i * 16)).toFixed(1)}px,0)`;
      });
      events.onMove(clamp(x));
    },
    { k: isScreen ? 190 : 240, c: isScreen ? 25 : 25 }
  );
  const measure = () => {
    height = card.offsetHeight;
  };

  let from = 1;
  const stopPull = pullDown(card, one('.panel-body'), one('.panel-head'), {
    start: () => {
      measure();
      from = slide.x;
      risers = [];
    },
    move: (distance) => slide.hold(clamp(from - distance / height, 0, 1)),
    end: (speed) => {
      if (speed > PULL_SPEED || slide.x < 1 - PULL_FAR) {
        thrown = -Math.max(0, speed) / height;
        events.onPull();
      } else slide.go(1, { v: -speed / height });
    },
  });

  return {
    open() {
      measure();
      thrown = 0;
      risers = [...root.querySelectorAll<HTMLElement>('.rise')].slice(0, RISERS);
      slide.go(1);
    },
    close() {
      measure();
      risers = [];
      slide.go(0, { v: thrown || undefined, end: events.onClosed });
      thrown = 0;
    },
    destroy() {
      stopPull();
      slide.hold(slide.x);
    },
  };
};
