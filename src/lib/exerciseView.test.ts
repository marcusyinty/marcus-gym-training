import { describe, expect, it } from 'vitest';
import { getEnrichedWorkoutProgram } from '../data/workoutProgram';
import { buildExerciseView } from './exerciseView';
import type { AppDataV3, LoggedSet } from './model';

const slots = getEnrichedWorkoutProgram().flatMap((day) => day.exercises);
const slotOf = (id: string) => slots.find((slot) => slot.id === id)!;
const set = (weight: string, reps: string, extra: Partial<LoggedSet> = {}): LoggedSet => ({ weight, reps, unit: 'kg', done: true, ...extra });
const logged = (slotId: string, performedExerciseId: string, sets: LoggedSet[]) => ({
  [slotId]: { slotId, exerciseId: slotId, performedExerciseId, sets: Object.fromEntries(sets.map((s, i) => [i, s])) },
});
const data = (current: object, past: object = {}, extra: Partial<AppDataV3> = {}): AppDataV3 => ({
  schemaVersion: 3,
  currentCycle: { id: 'now', startedAt: '2026-10-05T08:00:00', slots: { ...current } },
  archivedCycles: [{ id: 'past', startedAt: '2026-09-28T08:00:00', endedAt: '2026-10-05T08:00:00', slots: { ...past } }],
  bests: {},
  reportShownCycleIds: [],
  ...extra,
});
const press = 'incline-db-press';

describe('exercise screen', () => {
  it('starts at the first set that is not done', () => {
    expect(buildExerciseView(data({}), slotOf(press), 'en', 'kg')).toMatchObject({ current: 0, total: 3 });
    const gap = data({ [press]: { slotId: press, exerciseId: press, performedExerciseId: press, sets: { 0: set('45', '8'), 2: set('45', '7') } } });
    expect(buildExerciseView(gap, slotOf(press), 'en', 'kg').current).toBe(1);
    expect(buildExerciseView(data(logged(press, press, [set('45', '8'), set('45', '8'), set('45', '8')])), slotOf(press), 'en', 'kg').current).toBeNull();
  });

  it('shows each done set with its numbers and how it felt', () => {
    const view = buildExerciseView(data(logged(press, press, [set('45', '8', { tag: 'max' }), set('', '12'), set('', '', { done: false })])), slotOf(press), 'en', 'kg');
    expect(view.sets).toEqual([
      { index: 0, isDone: true, result: '45 × 8', tag: 'max' },
      { index: 1, isDone: true, result: '12 reps', tag: undefined },
      { index: 2, isDone: false, result: '', tag: undefined },
    ]);
    // Ticked in the old version without any number
    expect(buildExerciseView(data(logged(press, press, [set('', '')])), slotOf(press), 'zh', 'kg').sets[0].result).toBe('✓');
  });

  it('tells how the same set went last time, else the best, else what to aim for', () => {
    const past = logged(press, press, [set('45', '8', { updatedAt: '2026-09-29T10:00:00' }), set('45', '7')]);
    const bests = { [press]: { weight: '50', reps: '6', unit: 'kg' as const } };
    const view = buildExerciseView(data({}, past, { bests }), slotOf(press), 'en', 'kg');
    expect(view.infoFor(0)).toBe('Last (29 Sept): 45 kg × 8');
    expect(view.infoFor(2)).toBe('Best: 50 kg × 6');
    expect(buildExerciseView(data({}), slotOf(press), 'en', 'kg').infoFor(0)).toBe('');
  });

  it('offers more weight only before the first set', () => {
    const past = logged(press, press, [set('45', '8'), set('45', '8'), set('45', '8')]);
    expect(buildExerciseView(data({}, past), slotOf(press), 'en', 'kg').hint).toEqual({ weight: '47.5', reps: 6, reached: 8 });
    expect(buildExerciseView(data(logged(press, press, [set('45', '8')]), past), slotOf(press), 'en', 'kg').hint).toBeNull();
  });

  it('knows the swapped-in exercise: its name, its own note, no video, no description', () => {
    const swapped = data(logged(press, 'incline-machine-press', []), {}, { remarks: { [press]: 'Hole 3', 'incline-machine-press': 'Seat 4\nSlow' } });
    expect(buildExerciseView(swapped, slotOf(press), 'zh', 'kg')).toMatchObject({ name: '上斜器械推胸', note: 'Seat 4', isSwapped: true, canSwap: true, picture: null, cue: '' });
    expect(buildExerciseView(data({}), slotOf('rdl'), 'en', 'kg')).toMatchObject({ canSwap: false, isSwapped: false, note: '' });
  });
});
