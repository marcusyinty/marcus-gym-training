// The report opens with its bar being loaded: the plates of each day slide on from both ends, the bar bends and
// swings a little more with every pair, and the total counts up.
import { BAR, barDrop, barPath, barPlates, barTilt } from '../../lib/barbell';
import { buzz } from '../../motion/haptics';
import { clamp, isMotionReduced, spring } from '../../motion/spring';

export interface ReportStage {
  show: (total: number, text: (value: number) => string) => void;
  destroy: () => void;
}

const FIRST_MS = 330; // the screen is up by then
const NEXT_MS = 150;
const FAR = 210;
const TOUCH = 0.965; // a plate hits the one before it a moment before its spring has settled
const KICK = 5;

export const createReportStage = (root: HTMLElement, shares: number[]): ReportStage => {
  const bar = root.querySelector('.barbell-bar')!;
  const collars = [...root.querySelectorAll('.barbell-collar')];
  const groups = [...root.querySelectorAll('.barbell-plate')];
  const plates = barPlates(shares.length).map((plate, index) => ({ ...plate, group: groups[index], full: groups[index].querySelector('.is-full') }));
  const number = root.querySelector('.report-number')!;
  let total = 0;
  let textOf: (value: number) => string = String;
  let onBar = 0; // days

  const load = spring(
    0,
    (x) => {
      bar.setAttribute('d', barPath(x));
      collars.forEach((collar, index) => {
        const at = BAR.width / 2 + (index ? 1 : -1) * BAR.collar;
        collar.setAttribute('transform', `translate(0 ${barDrop(at, x).toFixed(2)})`);
      });
      for (const { group, centre } of plates) {
        const degrees = (barTilt(centre, x) * 180) / Math.PI;
        group.setAttribute('transform', `translate(0 ${barDrop(centre, x).toFixed(2)}) rotate(${degrees.toFixed(2)} ${centre} ${BAR.middle})`);
      }
    },
    { k: 130, c: 8, eps: 0.002 }
  );
  const counted = spring(
    0,
    (x) => {
      number.textContent = textOf(Math.round(total * clamp(x)));
    },
    { k: 26, c: 10, eps: 0.002 }
  );
  const land = (day: number) => {
    onBar += shares[day];
    load.go(onBar / shares.length, { v: load.v + KICK });
    buzz(14);
    counted.go(1);
  };
  const slides = shares.map((share, day) => {
    let isOn = false;
    return spring(
      share > 0 ? 0 : 1,
      (x) => {
        for (const plate of plates) if (plate.day === day) plate.full?.setAttribute('transform', `translate(${(plate.side * (1 - x) * FAR).toFixed(1)} 0)`);
        if (isOn || x < TOUCH) return;
        isOn = true;
        land(day);
      },
      { k: 190, c: 27 }
    );
  });
  slides.forEach((slide) => slide.redraw());
  load.redraw();

  const loaded = shares.flatMap((share, day) => (share > 0 ? [day] : []));
  let timers: number[] = [];
  if (isMotionReduced()) loaded.forEach((day) => slides[day].go(1));
  else timers = loaded.map((day, index) => window.setTimeout(() => slides[day].go(1), FIRST_MS + index * NEXT_MS));

  return {
    show(next, text) {
      total = next;
      textOf = text;
      counted.redraw();
    },
    destroy() {
      timers.forEach((timer) => window.clearTimeout(timer));
      for (const moving of [load, counted, ...slides]) moving.hold(moving.x);
    },
  };
};
