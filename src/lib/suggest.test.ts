import { describe, expect, it } from 'vitest';
import type { AppDataV3, Cycle, LoggedSet } from './model';
import { goUpHint, repRange, suggestSet, weightStep } from './suggest';

type SetSpec = [weight: string, reps: string, unit?: 'kg' | 'lbs', done?: boolean];
const sets = (specs: SetSpec[]): Record<number, LoggedSet> =>
  Object.fromEntries(specs.map(([weight, reps, unit = 'kg', done = true], i) => [i, { weight, reps, unit, done, updatedAt: '2026-10-05T10:00:00.000Z' }]));
const week = (id: string, slots: Record<string, SetSpec[]>, performed: Record<string, string> = {}): Cycle => ({
  id,
  startedAt: '2026-10-05T08:00:00.000Z',
  slots: Object.fromEntries(
    Object.entries(slots).map(([slotId, specs]) => [slotId, { slotId, exerciseId: slotId, performedExerciseId: performed[slotId] ?? slotId, sets: sets(specs) }])
  ),
});
const dataWith = (now: Cycle, past: Cycle[] = [], bests: AppDataV3['bests'] = {}): AppDataV3 => ({
  schemaVersion: 3,
  currentCycle: now,
  archivedCycles: past,
  bests,
  reportShownCycleIds: [],
});
const press = { id: 'incline-db-press', sets: '3', reps: '6–8' };
const last = week('past', { 'incline-db-press': [['60', '8'], ['60', '7'], ['57.5', '8']] });

describe('repRange', () => {
  it('reads the program texts', () => {
    expect(['6–8', '8–10/leg', '12–16 total', '15'].map(repRange)).toEqual([
      { low: 6, high: 8 },
      { low: 8, high: 10 },
      { low: 12, high: 16 },
      { low: 15, high: 15 },
    ]);
    expect(repRange('to failure')).toEqual({ low: 8, high: 12 });
  });
});

describe('suggestSet', () => {
  it('first set: what the same set was last time', () => {
    expect(suggestSet(dataWith(week('now', {}), [last]), press, 0, 'kg')).toEqual({ weight: '60', reps: '8', from: 'lastTime' });
    expect(suggestSet(dataWith(week('now', {}), [last]), press, 2, 'kg')).toEqual({ weight: '57.5', reps: '8', from: 'lastTime' });
  });

  it('keeps following last time while the weights match it, whatever the reps were', () => {
    const now = week('now', { 'incline-db-press': [['60', '6'], ['60', '8']] });
    expect(suggestSet(dataWith(now, [last]), press, 2, 'kg')).toEqual({ weight: '57.5', reps: '8', from: 'lastTime' });
  });

  it('repeats the set just done once this week went another way', () => {
    const now = week('now', { 'incline-db-press': [['62.5', '7']] });
    expect(suggestSet(dataWith(now, [last]), press, 1, 'kg')).toEqual({ weight: '62.5', reps: '7', from: 'lastSet' });
  });

  it('without history it repeats the set just done, then the best, then starts empty at the low end', () => {
    const now = week('now', { 'incline-db-press': [['40', '8']] });
    expect(suggestSet(dataWith(now), press, 1, 'kg')).toEqual({ weight: '40', reps: '8', from: 'lastSet' });
    expect(suggestSet(dataWith(week('now', {}), [], { 'incline-db-press': { weight: '55', reps: '6', unit: 'kg' } }), press, 0, 'kg')).toEqual({
      weight: '55',
      reps: '6',
      from: 'best',
    });
    expect(suggestSet(dataWith(week('now', {})), press, 0, 'kg')).toEqual({ weight: '', reps: '6', from: 'start' });
  });

  it('values already typed for the set but not ticked (from the old version) come first and are not lost', () => {
    const now = week('now', { 'incline-db-press': [['52.5', '6', 'kg', false]] });
    expect(suggestSet(dataWith(now, [last]), press, 0, 'kg')).toEqual({ weight: '52.5', reps: '6', from: 'typed' });
    // only a weight was typed: the reps come from last time
    const half = week('now', { 'incline-db-press': [['52.5', '', 'kg', false]] });
    expect(suggestSet(dataWith(half, [last]), press, 0, 'kg')).toEqual({ weight: '52.5', reps: '8', from: 'typed' });
    // only reps were typed: the weight comes from last time
    const reps = week('now', { 'incline-db-press': [['', '5', 'kg', false]] });
    expect(suggestSet(dataWith(reps, [last]), press, 0, 'kg')).toEqual({ weight: '60', reps: '5', from: 'typed' });
  });

  it('a done set shows exactly what was logged, body weight included', () => {
    const now = week('now', { 'incline-db-press': [['60', '8'], ['', '12']] });
    expect(suggestSet(dataWith(now, [last]), press, 0, 'kg')).toEqual({ weight: '60', reps: '8', from: 'typed' });
    expect(suggestSet(dataWith(now, [last]), press, 1, 'kg')).toEqual({ weight: '', reps: '12', from: 'typed' });
  });

  it('shows weights in the unit asked for, converted like everywhere else', () => {
    expect(suggestSet(dataWith(week('now', {}), [last]), press, 0, 'lbs')).toEqual({ weight: '132.3', reps: '8', from: 'lastTime' });
    // 60 kg this week equals 60 kg last time, also when shown in lbs
    const now = week('now', { 'incline-db-press': [['132.3', '8', 'lbs']] });
    expect(suggestSet(dataWith(now, [last]), press, 2, 'lbs')).toEqual({ weight: '126.8', reps: '8', from: 'lastTime' });
  });

  it('last time had fewer sets: the extra set follows its last one', () => {
    const two = week('past', { 'incline-db-press': [['60', '8'], ['55', '8']] });
    expect(suggestSet(dataWith(week('now', {}), [two]), press, 2, 'kg')).toEqual({ weight: '55', reps: '8', from: 'lastTime' });
  });

  it('sets that were only ticked last time say nothing: the next rule decides', () => {
    const ticked = week('past', { 'incline-db-press': [['', ''], ['', '']] });
    const best = { 'incline-db-press': { weight: '50', reps: '8', unit: 'kg' as const } };
    expect(suggestSet(dataWith(week('now', {}), [ticked], best), press, 0, 'kg')).toEqual({ weight: '50', reps: '8', from: 'best' });
  });

  it('a swapped-in exercise only looks at its own past', () => {
    const now = week('now', { 'incline-db-press': [] }, { 'incline-db-press': 'incline-machine-press' });
    expect(suggestSet(dataWith(now, [last]), press, 0, 'kg')).toEqual({ weight: '', reps: '6', from: 'start' });
  });
});

describe('goUpHint', () => {
  const allTop = (weight: string, unit: 'kg' | 'lbs' = 'kg') => week('past', { 'incline-db-press': [[weight, '8', unit], [weight, '8', unit], [weight, '9', unit]] });

  it('every set reached the top of the range last time: the next step up, starting at the low end', () => {
    expect(goUpHint(dataWith(week('now', {}), [allTop('60')]), press, 'kg')).toEqual({ weight: '62.5', reps: 6, reached: 8 });
    expect(goUpHint(dataWith(week('now', {}), [allTop('100')]), press, 'kg')).toEqual({ weight: '105', reps: 6, reached: 8 });
    expect(goUpHint(dataWith(week('now', {}), [allTop('135', 'lbs')]), press, 'lbs')).toEqual({ weight: '140', reps: 6, reached: 8 });
    expect(goUpHint(dataWith(week('now', {}), [allTop('200', 'lbs')]), press, 'lbs')).toEqual({ weight: '210', reps: 6, reached: 8 });
  });

  it('dumbbells in 2 kg steps go up by 2; other odd weights to the next round one that is a real step', () => {
    expect(goUpHint(dataWith(week('now', {}), [allTop('22')]), press, 'kg')?.weight).toBe('24');
    expect(goUpHint(dataWith(week('now', {}), [allTop('61.2')]), press, 'kg')?.weight).toBe('62.5');
    expect(goUpHint(dataWith(week('now', {}), [allTop('61.7')]), press, 'kg')?.weight).toBe('65');
  });

  it('says nothing when one set fell short, a set is missing, there was no weight, or a set is already done this week', () => {
    expect(goUpHint(dataWith(week('now', {}), [last]), press, 'kg')).toBeNull();
    expect(goUpHint(dataWith(week('now', {}), [week('past', { 'incline-db-press': [['60', '8'], ['60', '8']] })]), press, 'kg')).toBeNull();
    expect(goUpHint(dataWith(week('now', {}), [week('past', { 'incline-db-press': [['', '8'], ['', '8'], ['', '8']] })]), press, 'kg')).toBeNull();
    expect(goUpHint(dataWith(week('now', { 'incline-db-press': [['60', '8']] }), [allTop('60')]), press, 'kg')).toBeNull();
    expect(goUpHint(dataWith(week('now', {})), press, 'kg')).toBeNull();
  });

  it('"2–3" sets: two are enough', () => {
    const two = week('past', { 'incline-db-press': [['60', '8'], ['60', '8']] });
    expect(goUpHint(dataWith(week('now', {}), [two]), { ...press, sets: '2–3' }, 'kg')?.weight).toBe('62.5');
  });
});

describe('weightStep', () => {
  it('is the ruler step of the unit', () => {
    expect([weightStep('kg'), weightStep('lbs')]).toEqual([2.5, 5]);
  });
});
