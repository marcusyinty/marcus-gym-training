// The end of a training day: the room goes dark, three white lights come on one by one, chalk flies and the
// totals count up.
import { createChalk } from '../../motion/chalk';
import { buzz } from '../../motion/haptics';
import { clamp, isMotionReduced, spring } from '../../motion/spring';

export interface Total {
  value: number;
  text: (value: number) => string;
}

export interface FinishStage {
  open: (totals: Total[]) => void;
  close: () => void;
  destroy: () => void;
}

const FIRST_LIGHT_MS = 520;
const NEXT_LIGHT_MS = 430;

export const createFinishStage = (root: HTMLElement): FinishStage => {
  const lights = [...root.querySelectorAll<HTMLElement>('.finish-lights i')];
  const chalk = createChalk(root.querySelector('canvas')!, () => '#f6f4ef');
  let totals: Total[] = [];
  let timers: number[] = [];
  const stopTimers = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  };

  const reveal = spring(
    0,
    (x) => {
      root.style.visibility = x > 0.003 ? 'visible' : 'hidden';
      root.style.clipPath = x >= 1 ? '' : `circle(${(Math.max(0, x) * 130).toFixed(2)}% at 50% 26%)`;
    },
    { k: 85, c: 17, eps: 0.002 }
  );
  const lit = lights.map((light) =>
    spring(
      0,
      (x) => {
        light.style.setProperty('--lit', clamp(x).toFixed(3));
        light.style.transform = `scale(${0.72 + 0.28 * x})`;
      },
      { k: 520, c: 14 }
    )
  );
  const counted = spring(
    0,
    (x) => {
      const numbers = root.querySelectorAll('.finish-number');
      totals.forEach(({ value, text }, i) => {
        if (numbers[i]) numbers[i].textContent = text(Math.round(value * clamp(x)));
      });
    },
    { k: 26, c: 10, eps: 0.002 }
  );

  const lightUp = (index: number) => {
    const light = lights[index];
    const isLast = index === lights.length - 1;
    lit[index].go(1);
    buzz(40);
    const { left, top, width, height } = light.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    chalk.burst(left - box.left + width / 2, top - box.top + height / 2, isLast ? 170 : 70, isLast ? 900 : 620);
    if (isLast) counted.go(1);
  };

  return {
    open(next) {
      stopTimers();
      totals = next;
      counted.set(0);
      lit.forEach((light) => light.set(0));
      root.style.visibility = 'visible'; // at once: the focus moves in now
      reveal.go(1);
      if (isMotionReduced()) lights.forEach((_, index) => lightUp(index));
      else timers = lights.map((_, index) => window.setTimeout(() => lightUp(index), FIRST_LIGHT_MS + index * NEXT_LIGHT_MS));
    },
    close() {
      stopTimers();
      reveal.go(0, { end: chalk.stop });
    },
    destroy() {
      stopTimers();
      chalk.stop();
      for (const moving of [reveal, counted, ...lit]) moving.hold(moving.x);
    },
  };
};
