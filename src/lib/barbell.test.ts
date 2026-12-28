import { describe, expect, it } from 'vitest';
import { BAR, barDrop, barPath, barPlates } from './barbell';

describe('barbell', () => {
  it('has a pair of plates for each day, day 1 on the inside, all on the bar', () => {
    const plates = barPlates(5);
    expect(plates).toHaveLength(10);
    const right = plates.filter(({ side }) => side === 1).map(({ centre }) => centre);
    expect([...right].sort((a, b) => a - b)).toEqual(right);
    expect(plates.every(({ x }) => x > 3 && x + BAR.plate < BAR.width - 3)).toBe(true);
    // both sides alike
    expect(plates[0].centre + plates[1].centre).toBeCloseTo(BAR.width);
  });

  it('is straight when empty and hangs down at the ends when loaded', () => {
    expect(barDrop(0, 0)).toBeCloseTo(0);
    expect(barDrop(0, 1)).toBeGreaterThan(barDrop(0, 0.5));
    expect(barDrop(BAR.width / 2, 1)).toBeLessThan(0);
    expect(barPath(0)).toBe('M3 62.00Q173 62.00 343 62.00');
  });
});
