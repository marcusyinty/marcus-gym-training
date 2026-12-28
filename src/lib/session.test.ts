import { describe, expect, it } from 'vitest';
import type { AppDataV3, LoggedSet } from './model';
import { daySummary } from './session';

const day = { id: 'day-1', exercises: [{ id: 'incline-db-press', sets: '3' }, { id: 'lat-pulldown', sets: '3' }] };
const set = (weight: string, reps: string, updatedAt?: string, done = true, unit: 'kg' | 'lbs' = 'kg'): LoggedSet => ({ weight, reps, unit, done, ...(updatedAt ? { updatedAt } : {}) });
const dataWith = (slots: Record<string, LoggedSet[]>): AppDataV3 => ({
  schemaVersion: 3,
  currentCycle: {
    id: 'now',
    startedAt: '2026-10-05T08:00:00.000Z',
    slots: Object.fromEntries(Object.entries(slots).map(([slotId, sets]) => [slotId, { slotId, exerciseId: slotId, performedExerciseId: slotId, sets: Object.fromEntries(sets.map((s, i) => [i, s])) }])),
  },
  archivedCycles: [],
  bests: {},
  reportShownCycleIds: [],
});
// Local times, like a phone saves them
const at = (d: number, h: number, m: number) => new Date(2026, 9, d, h, m).toISOString();

describe('daySummary', () => {
  it('counts the sets done, the weight lifted and the minutes from the first to the last set', () => {
    const data = dataWith({ 'incline-db-press': [set('60', '8', at(5, 18, 0)), set('60', '8', at(5, 18, 4))], 'lat-pulldown': [set('50', '10', at(5, 18, 52)), set('50', '10', at(5, 18, 56), false)] });
    expect(daySummary(data, day, 'kg')).toEqual({ sets: 3, volume: 1460, minutes: 52 });
  });

  it('adds the weight up in the unit shown', () => {
    expect(Math.round(daySummary(dataWith({ 'incline-db-press': [set('100', '1')] }), day, 'lbs').volume)).toBe(220);
  });

  it('leaves the time out when it makes no sense: one set, too short, over 4 hours', () => {
    expect(daySummary(dataWith({ 'incline-db-press': [set('60', '8', at(5, 18, 0))] }), day, 'kg').minutes).toBeNull();
    expect(daySummary(dataWith({ 'incline-db-press': [set('60', '8', at(5, 18, 0)), set('60', '8', at(5, 18, 3))] }), day, 'kg').minutes).toBeNull();
    expect(daySummary(dataWith({ 'incline-db-press': [set('60', '8', at(5, 9, 0)), set('60', '8', at(5, 18, 0))] }), day, 'kg').minutes).toBeNull();
    expect(daySummary(dataWith({ 'incline-db-press': [set('60', '8'), set('60', '8')] }), day, 'kg').minutes).toBeNull();
  });

  it('only counts the latest workout, not one two days or some hours before', () => {
    for (const before of [at(3, 18, 0), at(5, 9, 0)]) {
      const data = dataWith({ 'incline-db-press': [set('60', '8', before), set('60', '8', at(5, 18, 0)), set('60', '8', at(5, 18, 30))] });
      expect(daySummary(data, day, 'kg').minutes).toBe(30);
    }
  });

  it('goes on past midnight', () => {
    const data = dataWith({ 'incline-db-press': [set('60', '8', at(5, 23, 10)), set('60', '8', at(5, 23, 50)), set('60', '8', at(6, 0, 20))] });
    expect(daySummary(data, day, 'kg').minutes).toBe(70);
  });
});
