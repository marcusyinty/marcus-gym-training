// The plates drawn on the bar for a weight. The picture shares the whole weight between the two sides, also for
// dumbbells and machines: it shows how heavy a set is, it is not a loading plan.
import type { WeightUnit } from './units';

export interface Plate {
  weight: number;
  height: number; // px
  width: number; // px
  stripe: string; // the thin stripe of the real competition colour code
}

const plate = (weight: number, height: number, width: number, stripe: string): Plate => ({ weight, height, width, stripe });

export const PLATES: Record<WeightUnit, Plate[]> = {
  kg: [
    plate(25, 100, 17, '#c4473b'),
    plate(20, 100, 15, '#4a78b8'),
    plate(15, 88, 14, '#cda53a'),
    plate(10, 74, 13, '#4f9465'),
    plate(5, 56, 11, '#e9e6df'),
    plate(2.5, 42, 10, '#c4473b'),
    plate(1.25, 32, 9, '#a9a6aa'),
  ],
  lbs: [
    plate(45, 100, 17, '#4a78b8'),
    plate(35, 88, 15, '#cda53a'),
    plate(25, 76, 14, '#4f9465'),
    plate(10, 58, 12, '#e9e6df'),
    plate(5, 44, 10, '#c4473b'),
    plate(2.5, 32, 9, '#a9a6aa'),
  ],
};

export const platesPerSide = (weight: number, unit: WeightUnit): number[] => {
  let left = weight / 2;
  const side: number[] = [];
  for (const { weight: size } of PLATES[unit]) {
    while (left >= size - 0.001) {
      side.push(size);
      left -= size;
    }
  }
  return side;
};
