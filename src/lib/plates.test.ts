import { describe, expect, it } from 'vitest';
import { PLATES, platesPerSide } from './plates';

describe('platesPerSide', () => {
  it('loads half the weight on each side, heaviest plate first', () => {
    expect(platesPerSide(60, 'kg')).toEqual([25, 5]);
    expect(platesPerSide(62.5, 'kg')).toEqual([25, 5, 1.25]);
    expect(platesPerSide(2.5, 'kg')).toEqual([1.25]);
    expect(platesPerSide(135, 'lbs')).toEqual([45, 10, 10, 2.5]);
  });

  it('leaves out what no plate can make, and shows an empty bar for nothing', () => {
    expect(platesPerSide(22, 'kg')).toEqual([10]);
    expect(platesPerSide(0, 'kg')).toEqual([]);
    expect(platesPerSide(1, 'kg')).toEqual([]);
  });

  it('survives very heavy leg presses', () => {
    expect(platesPerSide(400, 'kg')).toEqual(Array(8).fill(25));
  });

  it('knows how every plate looks', () => {
    for (const unit of ['kg', 'lbs'] as const) for (const plate of PLATES[unit]) expect(plate.height * plate.width).toBeGreaterThan(0);
  });
});
