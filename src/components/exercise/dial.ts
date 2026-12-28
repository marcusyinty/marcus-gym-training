// The bar with its plates, the big number and the ruler under it. One spring, the ruler's position in steps,
// moves all three. What counts is where the ruler is heading: a set can be logged while it still moves.
import { PLATES, platesPerSide } from '../../lib/plates';
import { weightStep } from '../../lib/suggest';
import { formatWeight, parseNumber, WeightUnit } from '../../lib/units';
import { drag } from '../../motion/drag';
import { buzz } from '../../motion/haptics';
import { clamp, isMotionReduced, lerp, Spring, spring } from '../../motion/spring';

export const RULER_GAP = 14; // px between two steps
export const RULER_MAX: Record<WeightUnit, number> = { kg: 400, lbs: 900 };

export interface Dial {
  // weight: text in `unit`, '' for body weight. 'arrive' runs up to it, 'pin' shows the text at once (while typing)
  show: (weight: string, unit: WeightUnit, how?: 'move' | 'arrive' | 'pin') => void;
  destroy: () => void;
}

const HEAVY = 36; // steps at which the number is at its boldest
const EDGE = 0.3;
const OUT = 160; // px a plate starts away from the bar
const BAR_START = 22; // px of bare bar outside the plates
const PLATE_GAP = 3;

export const createDial = (root: HTMLElement, { bodyWeight, onChange }: { bodyWeight: () => string; onChange: (weight: string) => void }): Dial => {
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const ruler = one('.ruler');
  const strip = one('.ruler-strip');
  const number = one('.bar-number');
  const bar = one('.bar-plates');

  let unit: WeightUnit = 'kg';
  let text = '';
  let target = 0;
  let isHeld = false; // a finger moves the ruler: only whole steps
  let isPinned = false;
  let shownText: string | null = null;
  let letters = '';

  const max = () => RULER_MAX[unit] / weightStep(unit);
  const gridText = (steps: number) => (steps <= 0 ? '' : formatWeight(steps * weightStep(unit)));

  // ---- plates
  const plates = new Map<string, { sides: HTMLElement[]; slide: Spring }>();
  const slideTo = (sides: HTMLElement[]) => (x: number) => {
    sides[0].style.transform = `translateX(${x}px)`;
    sides[1].style.transform = `translateX(${-x}px)`;
    for (const side of sides) side.style.opacity = String(clamp((OUT - x) / 40));
  };
  const load = (weight: number) => {
    const side = platesPerSide(weight, unit).map((size) => PLATES[unit].find((plate) => plate.weight === size)!);
    // The plates share what is left beside the number
    const numberWidth = Math.max(3, (shownText || '000').length) * 44;
    const room = (root.clientWidth - numberWidth) / 2 - BAR_START;
    const needed = side.reduce((sum, plate) => sum + plate.width + PLATE_GAP, 0);
    const squeeze = Math.min(1, room / Math.max(1, needed));
    const wanted = new Set<string>();
    const count: Record<number, number> = {};
    let x = BAR_START;
    for (const plate of side) {
      count[plate.weight] = (count[plate.weight] ?? 0) + 1;
      const key = `${unit}/${plate.weight}/${count[plate.weight]}`;
      wanted.add(key);
      let entry = plates.get(key);
      if (!entry) {
        const sides = ['left', 'right'].map((edge) => {
          const element = document.createElement('div');
          element.className = 'bar-plate';
          element.style.cssText = `${edge}:0;width:${plate.width}px;--h:${plate.height}px;--stripe:${plate.stripe}`;
          bar.append(element);
          return element;
        });
        entry = { sides, slide: spring(OUT, slideTo(sides), { k: 480, c: 25, eps: 0.05 }) };
        entry.slide.set(OUT);
        plates.set(key, entry);
      }
      if (entry.slide.to !== x) entry.slide.go(x);
      x += (plate.width + PLATE_GAP) * squeeze;
    }
    for (const [key, { sides, slide }] of plates) {
      if (wanted.has(key)) continue;
      plates.delete(key);
      slide.go(OUT, { end: () => sides.forEach((element) => element.remove()) });
    }
  };

  // ---- number
  const write = (next: string) => {
    if (next === shownText) return;
    shownText = next;
    number.textContent = next || bodyWeight();
    number.classList.toggle('is-words', next === '');
    load(parseNumber(next) ?? 0);
  };

  const position = spring(
    0,
    (x) => {
      strip.style.transform = `translate3d(${-x * RULER_GAP}px,0,0)`;
      const bold = clamp(x / HEAVY);
      const nextLetters = `"wght" ${Math.round(lerp(440, 900, bold))},"wdth" ${Math.round(lerp(68, 84, bold))}`;
      if (nextLetters !== letters) {
        letters = nextLetters;
        number.style.fontVariationSettings = letters;
      }
      const isThere = isPinned || (!isHeld && Math.abs(x - target) < 0.5);
      const next = isThere ? text : gridText(clamp(Math.round(x), 0, max()));
      if (next !== shownText) {
        if (isHeld) buzz(4);
        write(next);
      }
    },
    { k: 210, c: 25, eps: 0.002 }
  );

  const choose = (steps: number, speed?: number) => {
    isHeld = false;
    isPinned = false;
    target = clamp(Math.round(steps), 0, max());
    const next = gridText(target);
    if (next !== text) {
      text = next;
      onChange(text);
    }
    position.go(target, { v: speed });
  };

  let from = 0;
  const stopDrag = drag(ruler, 'x', {
    down: () => position.hold(position.x), // caught in flight
    cancel: () => position.go(target),
    start: () => {
      from = position.x;
      isHeld = true;
      isPinned = false;
    },
    move: (distance) => {
      const x = from - distance / RULER_GAP;
      position.hold(x < 0 ? x * EDGE : x > max() ? max() + (x - max()) * EDGE : x);
    },
    end: (speed) => choose(position.x - (speed / RULER_GAP) * 0.2, -speed / RULER_GAP),
    tap: (event) => {
      const { left, width } = ruler.getBoundingClientRect();
      choose(position.x + (event.clientX - left - width / 2) / RULER_GAP);
    },
  });
  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    // From 22 one step up is 22.5, one down 20
    choose(step > 0 ? Math.floor(target + 1e-6) + step : Math.ceil(target - 1e-6) + step);
  };
  ruler.addEventListener('keydown', onKey);

  let arriving = 0;
  return {
    show(weight, nextUnit, how = 'move') {
      window.clearTimeout(arriving);
      const value = parseNumber(weight) ?? (Number.parseFloat(weight) || 0);
      if (unit !== nextUnit) shownText = null;
      unit = nextUnit;
      // Zero and nothing are the same: body weight
      text = value > 0 ? (parseNumber(weight) === null ? formatWeight(value) : weight.trim()) : '';
      target = Math.min(value / weightStep(unit), max());
      isHeld = false;
      isPinned = how === 'pin';
      if (isPinned) write(text);
      if (how !== 'arrive' || isMotionReduced()) {
        position.go(target);
        return;
      }
      position.set(Math.max(0, target - 9));
      arriving = window.setTimeout(() => position.go(target), 170);
    },
    destroy() {
      window.clearTimeout(arriving);
      stopDrag();
      ruler.removeEventListener('keydown', onKey);
      position.hold(position.x);
      for (const { slide } of plates.values()) slide.hold(slide.x);
      bar.replaceChildren();
    },
  };
};
