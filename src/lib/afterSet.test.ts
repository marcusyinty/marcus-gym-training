import { describe, expect, it } from 'vitest';
import { getEnrichedWorkoutProgram } from '../data/workoutProgram';
import { logOutcome, nextUpText } from './afterSet';
import { logSetActions, SetToLog } from './logSet';
import type { AppDataV3 } from './model';
import { reduce } from './store/reducer';

const now = new Date('2026-10-06T10:00:00.000Z');
const day = getEnrichedWorkoutProgram()[1]; // Day 2
const [first, second] = day.exercises;
const empty: AppDataV3 = {
  schemaVersion: 3,
  currentCycle: { id: 'now', startedAt: '2026-10-05T08:00:00.000Z', slots: {} },
  archivedCycles: [],
  bests: {},
  reportShownCycleIds: [],
};
const set = (slotId: string, setIndex: number, weight = '60', reps = '8'): SetToLog => ({ slotId, setIndex, weight, reps, unit: 'kg' });
const log = (data: AppDataV3, ...sets: SetToLog[]) =>
  sets.reduce((state, one) => logSetActions(state, one).reduce((s, action) => reduce(s, action, { now }), state), data);
const count = (sets: string) => Number(sets.match(/\d+(?!.*\d)/)![0]);
const allOf = (slot: { id: string; sets: string }) => Array.from({ length: count(slot.sets) }, (_, i) => set(slot.id, i));

describe('logOutcome', () => {
  it('a new set starts a rest, a correction does not', () => {
    expect(logOutcome(empty, day, set(first.id, 0), now)).toEqual({ isTick: true, isNewBest: false, completesExercise: false, completesDay: false });
    const data = log(empty, set(first.id, 0));
    expect(logOutcome(data, day, set(first.id, 0, '62.5'), now).isTick).toBe(false);
    expect(logOutcome(data, day, set(first.id, 0), now).isTick).toBe(false);
  });

  it('a new best is one that beats an older best', () => {
    const data = log(empty, set(first.id, 0));
    expect(logOutcome(data, day, set(first.id, 1, '65'), now).isNewBest).toBe(true);
    expect(logOutcome(data, day, set(first.id, 1, '60'), now).isNewBest).toBe(false);
    expect(logOutcome(data, day, set(first.id, 1, '', '20'), now).isNewBest).toBe(false);
  });

  it('knows the last set of an exercise and of the day', () => {
    const almost = allOf(first).slice(0, -1);
    const last = allOf(first)[almost.length];
    expect(logOutcome(log(empty, ...almost), day, last, now)).toMatchObject({ completesExercise: true, completesDay: false });
    const others = day.exercises.slice(1).flatMap(allOf);
    expect(logOutcome(log(empty, ...others, ...almost), day, last, now)).toMatchObject({ completesExercise: true, completesDay: true });
  });
});

describe('nextUpText', () => {
  it('names the next set with the numbers it will start with', () => {
    const data = log(empty, set(first.id, 0));
    expect(nextUpText(data, day, first.id, 'en', 'kg')).toBe(`Next: set 2 of ${count(first.sets)}, 60 kg × 8`);
    expect(nextUpText(data, day, first.id, 'zh', 'kg')).toBe(`下一组：第 2 / ${count(first.sets)} 组，60 kg × 8`);
  });

  it('after the last set names the next exercise that is still open', () => {
    const data = log(empty, ...allOf(first));
    expect(nextUpText(data, day, first.id, 'en', 'kg')).toBe(`Next: ${second.name}`);
    // The last one of the list was done early: back to the top
    const lastSlot = day.exercises[day.exercises.length - 1];
    expect(nextUpText(log(empty, ...allOf(lastSlot)), day, lastSlot.id, 'en', 'kg')).toBe(`Next: ${first.name}`);
    expect(nextUpText(log(empty, ...day.exercises.flatMap(allOf)), day, first.id, 'en', 'kg')).toBe('');
  });
});
