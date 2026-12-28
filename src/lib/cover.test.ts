import { describe, expect, it } from 'vitest';
import { coverPosition, coverTop } from './cover';

describe('cover', () => {
  it('keeps the focus in the middle of the window', () => {
    expect(coverTop(0.5, 700, 300)).toBe(-200); // 350 lies at 150
    expect(coverTop(0.6, 700, 300)).toBe(-270);
  });
  it('never shows an edge of the picture', () => {
    expect(coverTop(0.05, 700, 300)).toBe(0);
    expect(coverTop(0.98, 700, 300)).toBe(-400);
  });
  it('centres a picture that is smaller than the window', () => {
    expect(coverTop(0.3, 700, 800)).toBe(50);
  });
  it('gives the same cut as object-position', () => {
    expect(coverPosition(0.5, 66 / 80)).toBe('50% 50.0%');
    // 66 wide: picture 117.33 high, window 80
    const top = coverTop(0.6, 117.333, 80);
    const percent = parseFloat(coverPosition(0.6, 66 / 80).split(' ')[1]);
    expect(((80 - 117.333) * percent) / 100).toBeCloseTo(top, 1);
  });
});
