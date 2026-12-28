import { describe, expect, it } from 'vitest';
import { createWater, Tank } from './water';

const tank: Tank = { x: 0, y: 0, width: 390, height: 800, level: 0.5, ripple: 1 };
// Every y in the path between the two bottom corners
const surface = (path: string) => [...path.matchAll(/Q[\d.-]+ ([\d.-]+)/g)].map((match) => Number(match[1]));

describe('water', () => {
  it('a hit makes waves that calm down again', () => {
    const water = createWater();
    expect(water.isCalm()).toBe(true);
    water.hit(0.5, 400);
    water.step(0.016);
    expect(water.isCalm()).toBe(false);
    const ys = surface(water.path(tank, 0, true));
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
    for (let i = 0; i < 600; i++) water.step(0.016);
    expect(water.isCalm()).toBe(true);
  });

  it('the surface stands at the level: full covers the top, empty lies below the bottom', () => {
    const water = createWater();
    const flat = (level: number) => surface(water.path({ ...tank, level }, 0, true))[0];
    expect(flat(1)).toBeLessThan(0);
    expect(flat(0)).toBeGreaterThan(800);
    expect(flat(0.5)).toBeGreaterThan(380);
    expect(flat(0.5)).toBeLessThan(420);
  });

  it('stays inside a small tank somewhere else on the screen', () => {
    const water = createWater();
    const pill = { x: 150, y: 14, width: 90, height: 44, level: 0.5, ripple: 0.2 };
    const ys = surface(water.path(pill, 500, false));
    expect(Math.min(...ys)).toBeGreaterThan(14);
    expect(Math.max(...ys)).toBeLessThan(58);
  });

  it('never blows up when it is hit over and over on a slow phone', () => {
    const water = createWater();
    for (let i = 0; i < 400; i++) {
      water.hit(Math.random(), 900);
      water.step(0.032);
    }
    const ys = surface(water.path(tank, 0, true));
    expect(ys.every((y) => Number.isFinite(y) && Math.abs(y - 400) < 700)).toBe(true);
  });
});
