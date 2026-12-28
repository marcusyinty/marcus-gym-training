// Moves the day pages. One number, the page we are at (2.4 is on the way from day 3 to day 4), drives everything:
// the plate rolls, the floor and the light pass by, the title and the list travel at their own speeds.
import { buzz } from '../../motion/haptics';
import { drag } from '../../motion/drag';
import { clamp, isMotionReduced, lerp, spring } from '../../motion/spring';

export interface HomeStage {
  readonly day: number; // where it is, or is heading
  goTo: (day: number, speed?: number) => void;
  setProgress: (day: number, share: number) => void; // the plate's ring and the rack
  setDone: (slotId: string, isDone: boolean) => void; // the tick over a row's picture
  setBehind: (amount: number) => void; // 1 when something covers the page
  destroy: () => void;
}

const PLATE_RADIUS = 165;
const TILE = 260;
const PLATE_TRAVEL = 1.4; // in page widths
const TITLE_TRAVEL = 1.2;
const EDGE = 0.35; // how far it gives at the first and last day

const modulo = (x: number, n: number) => ((x % n) + n) % n;

export const createHomeStage = (root: HTMLElement, { startDay, onDay }: { startDay: number; onDay: (day: number) => void }): HomeStage => {
  const one = <T extends Element = HTMLElement>(selector: string, from: Element = root) => from.querySelector<T>(selector)!;
  const all = <T extends Element = HTMLElement>(selector: string, from: Element = root) => [...from.querySelectorAll<T>(selector)];

  const floor = one('.home-floor');
  const beam = one('.home-beam');
  const pages = all('.day').map((page) => ({
    page,
    plates: all('.plate', page),
    disc: one<SVGElement>('.plate svg', page),
    shine: one('.plate-shine', page),
    title: one('.day-hero > .day-title', page),
    plateTitle: one('.plate-title .day-title', page),
    list: one('.day-list', page),
    rows: all('.row', page),
    ring: one<SVGElement>('.plate-ring', page),
  }));
  const rack = all('.rack-plate').map((plate) => ({ plate, fill: one('.rack-fill', plate), lit: one('.rack-lit', plate) }));
  const lastDay = pages.length - 1;

  let width = root.clientWidth;
  let passing = startDay;
  let target = startDay;

  const pager = spring(
    startDay,
    (at, speed) => {
      const nearest = clamp(Math.round(at), 0, lastDay);
      if (nearest !== passing) {
        passing = nearest;
        buzz(6);
      }
      floor.style.transform = `translate3d(${modulo(-at * width * PLATE_TRAVEL, TILE) - TILE}px,0,0)`;
      beam.style.transform = `translate3d(${lerp(width * 1.25, -width * 0.95, at - Math.floor(at))}px,0,0) rotate(16deg)`;
      const lean = `skewX(${clamp(-speed * 1.6, -9, 9)}deg)`;
      pages.forEach(({ page, plates, disc, shine, title, plateTitle, list, rows }, index) => {
        const offset = index - at;
        const isNear = Math.abs(offset) < 1.3;
        page.style.visibility = isNear ? 'visible' : 'hidden';
        if (!isNear) return;
        const plateX = offset * width * PLATE_TRAVEL;
        const titleX = offset * width * TITLE_TRAVEL;
        for (const plate of plates) plate.style.transform = `translate3d(${plateX}px,0,0)`;
        disc.style.transform = `rotate(${plateX / PLATE_RADIUS + spin.x}rad)`;
        shine.style.transform = `rotate(${offset * 55}deg)`;
        title.style.transform = `translate3d(${titleX}px,0,0) ${lean}`;
        plateTitle.style.transform = `translate3d(${titleX - plateX}px,0,0) ${lean}`;
        list.style.transform = `translate3d(${offset * width}px,0,0)`;
        rows.forEach((row, k) => {
          row.style.transform = `translate3d(${offset * k * 26}px,0,0)`;
        });
      });
    },
    { k: 150, c: 19, eps: 0.0005 }
  );
  // A tap on the plate gives it a turn
  const spin = spring(0, () => pager.redraw(), { k: 26, c: 6, eps: 0.002 });

  const lifts = rack.map(({ plate, lit }) =>
    spring(
      0,
      (x) => {
        plate.style.transform = `translateY(${-x * 7}px) scale(${1 + x * 0.12},${1 + x * 0.18})`;
        lit.style.opacity = String(clamp(x));
        plate.classList.toggle('is-lit', x > 0.5);
        paintNumber(plate);
      },
      { k: 420, c: 17 }
    )
  );
  const paintNumber = (plate: Element) => plate.classList.toggle('is-pale', plate.classList.contains('is-lit') || plate.classList.contains('is-full'));
  const progress = pages.map(({ ring }, index) =>
    spring(
      0,
      (x) => {
        ring.setAttribute('stroke-dasharray', `${Math.max(0, x * 100)} 200`);
        const { plate, fill } = rack[index];
        fill.style.transform = `scaleY(${clamp(x)})`;
        plate.classList.toggle('is-full', x > 0.62);
        paintNumber(plate);
      },
      { k: 90, c: 15 }
    )
  );
  const ticks = new Map(
    all('.row').map((row) => {
      const tick = one('.row-tick', row);
      return [row.dataset.slot!, spring(0, (x) => (tick.style.transform = `scale(${Math.max(0, x)})`), { k: 380, c: 18 })];
    })
  );
  const behind = spring(0, (x) => {
    // On wide screens the page would shrink away from the window's edges
    root.style.transform = x > 0 && width < 560 ? `scale(${1 - 0.07 * clamp(x)})` : '';
  });

  let intro = 0;
  const goTo = (day: number, speed?: number) => {
    window.clearTimeout(intro);
    const next = clamp(day, 0, lastDay);
    if (next !== target) onDay(next);
    target = next;
    pager.go(next, { v: speed });
    lifts.forEach((lift, index) => lift.go(index === next ? 1 : 0));
  };

  let from = 0;
  const stopDrag = drag(root, 'x', {
    start: () => {
      window.clearTimeout(intro);
      from = pager.x;
    },
    move: (distance) => {
      const at = from - distance / width;
      pager.hold(at < 0 ? at * EDGE : at > lastDay ? lastDay + (at - lastDay) * EDGE : at);
    },
    end: (speed) => {
      const start = Math.round(from);
      goTo(Math.round(clamp(pager.x - (speed / width) * 0.22, start - 1, start + 1)), -speed / width);
    },
    tap: (event) => {
      if ((event.target as Element).closest('button')) return;
      const plate = pages[target].plates[0].getBoundingClientRect();
      const distance = Math.hypot(event.clientX - plate.left - plate.width / 2, event.clientY - plate.top - plate.height / 2);
      if (distance > PLATE_RADIUS) return;
      buzz(12);
      spin.go(spin.to - Math.PI * 2);
    },
  });

  const resize = () => {
    width = root.clientWidth;
    pager.redraw();
  };
  window.addEventListener('resize', resize);

  // The first page rolls in while the lights come on
  if (isMotionReduced()) goTo(startDay);
  else {
    pager.set(startDay - 1);
    intro = window.setTimeout(() => goTo(startDay), 420);
  }

  return {
    get day() {
      return target;
    },
    goTo,
    setProgress: (day, share) => progress[day].to !== share && progress[day].go(share),
    setDone: (slotId, isDone) => {
      const tick = ticks.get(slotId);
      if (tick && tick.to !== Number(isDone)) tick.go(Number(isDone));
    },
    setBehind: (amount) => behind.set(amount),
    destroy: () => {
      window.clearTimeout(intro);
      window.removeEventListener('resize', resize);
      stopDrag();
      for (const moving of [pager, spin, behind, ...lifts, ...progress, ...ticks.values()]) moving.hold(moving.x);
    },
  };
};
