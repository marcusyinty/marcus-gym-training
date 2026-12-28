// A number that rolls like the counter of an old scale. It can be sent on while it is still rolling.
import { spring } from './spring';

export interface Roller {
  show: (text: string, animate?: boolean) => void;
}

// `element` clips its content (overflow hidden) and is one line high
export const createRoller = (element: HTMLElement): Roller => {
  const upper = document.createElement('span');
  const lower = document.createElement('span');
  element.replaceChildren(upper, lower);
  let drawn = NaN;
  const roll = spring(
    0,
    (x) => {
      const whole = Math.floor(x);
      if (whole !== drawn) {
        drawn = whole;
        upper.textContent = String(whole);
        lower.textContent = String(whole + 1);
        element.classList.toggle('is-long', whole > 99);
      }
      upper.style.transform = `translateY(${-(x - whole) * 100}%)`;
      lower.style.transform = `translateY(${(1 - (x - whole)) * 100}%)`;
    },
    { k: 260, c: 20, eps: 0.004 }
  );
  return {
    show(text, animate = true) {
      const number = Number(text);
      if (text.trim() !== '' && Number.isInteger(number)) {
        if (animate && !Number.isNaN(drawn)) roll.go(number);
        else roll.set(number);
        return;
      }
      // "8.5", or nothing yet: written as it is
      roll.set(0);
      drawn = NaN;
      upper.textContent = text || '–';
      upper.style.transform = '';
      lower.textContent = '';
      element.classList.toggle('is-long', text.length > 3);
    },
  };
};
