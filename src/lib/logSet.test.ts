import { describe, expect, it } from 'vitest';
import { logSetActions } from './logSet';
import type { AppDataV3 } from './model';
import { reduce, StoreAction } from './store/reducer';
import { completedIndexes, previousBest, setDetails, setTags } from './store/selectors';

const now = new Date('2026-10-06T10:00:00.000Z');
const empty: AppDataV3 = {
  schemaVersion: 3,
  currentCycle: { id: 'now', startedAt: '2026-10-05T08:00:00.000Z', slots: {} },
  archivedCycles: [],
  bests: {},
  reportShownCycleIds: [],
};
const run = (data: AppDataV3, actions: StoreAction[]) => actions.reduce((state, action) => reduce(state, action, { now }), data);
const log = (data: AppDataV3, setIndex: number, weight: string, reps: string, unit: 'kg' | 'lbs' = 'kg') =>
  run(data, logSetActions(data, { slotId: 'rdl', setIndex, weight, reps, unit }));

describe('logSetActions', () => {
  it('logs a new set: weight, reps, tick, time and best', () => {
    const data = log(empty, 0, '60', '8');
    expect(completedIndexes(data, 'rdl')).toEqual([0]);
    expect(setDetails(data, 'rdl')[0]).toEqual({ setNumber: 1, weight: '60', reps: '8', unit: 'kg', timestamp: now.toISOString() });
    expect(previousBest(data, 'rdl')).toEqual({ weight: '60', reps: '8', unit: 'kg' });
  });

  it('body weight is saved as no weight', () => {
    const data = log(empty, 0, '', '15');
    expect(setDetails(data, 'rdl')[0]).toMatchObject({ weight: '', reps: '15' });
    expect(previousBest(data, 'rdl')).toBeUndefined();
  });

  it('correcting a done set keeps it ticked and tagged, and a half-changed pair never becomes a best', () => {
    let data = log(empty, 0, '60', '12');
    data = run(data, [{ type: 'setTag', slotId: 'rdl', setIndex: 0, tag: 'max' }]);
    // 60 × 12 was meant to be 100 × 3: 100 × 12 must not appear anywhere on the way
    data = log(data, 0, '100', '3');
    expect(completedIndexes(data, 'rdl')).toEqual([0]);
    expect(setTags(data, 'rdl')).toEqual({ 0: 'max' });
    expect(setDetails(data, 'rdl')[0]).toMatchObject({ weight: '100', reps: '3' });
    expect(previousBest(data, 'rdl')).toEqual({ weight: '100', reps: '3', unit: 'kg' });
  });

  it('a weight stored in the other unit stays as it was typed when only the reps change', () => {
    const data = log(log(empty, 0, '60', '8'), 0, '132.3', '9', 'lbs');
    expect(setDetails(data, 'rdl')[0]).toMatchObject({ weight: '60', unit: 'kg', reps: '9' });
    const changed = log(data, 0, '135', '9', 'lbs');
    expect(setDetails(changed, 'rdl')[0]).toMatchObject({ weight: '135', unit: 'lbs', reps: '9' });
  });

  it('a changed weight to body weight clears the old one', () => {
    const data = log(log(empty, 0, '60', '8'), 0, '', '8');
    expect(setDetails(data, 'rdl')[0]).toMatchObject({ weight: '', reps: '8' });
  });

  it('does nothing when a done set is saved unchanged', () => {
    const data = log(empty, 0, '60', '8');
    expect(logSetActions(data, { slotId: 'rdl', setIndex: 0, weight: '60', reps: '8', unit: 'kg' })).toEqual([]);
  });

  it('logs numbers typed earlier but never ticked', () => {
    let data = run(empty, [{ type: 'editWeight', slotId: 'rdl', setIndex: 1, weight: '52.5', unit: 'kg' }]);
    data = log(data, 1, '52.5', '8');
    expect(completedIndexes(data, 'rdl')).toEqual([1]);
    expect(setDetails(data, 'rdl')[1]).toMatchObject({ weight: '52.5', reps: '8' });
  });
});
