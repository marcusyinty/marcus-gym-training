import { describe, expect, it } from 'vitest';
import { getEnrichedWorkoutProgram } from '../data/workoutProgram';
import { buildDayViews, startDayIndex } from './dayView';
import type { AppDataV3, LoggedSet } from './model';
import { exerciseIdForSlotId } from './exerciseIds';

const days = getEnrichedWorkoutProgram();
const now = new Date('2026-10-07T18:00:00');
const set = (weight: string, reps: string, extra: Partial<LoggedSet> = {}): LoggedSet => ({ weight, reps, unit: 'kg', done: true, ...extra });
const slot = (slotId: string, sets: LoggedSet[], performedExerciseId = exerciseIdForSlotId(slotId)) => ({
  [slotId]: { slotId, exerciseId: exerciseIdForSlotId(slotId), performedExerciseId, sets: Object.fromEntries(sets.map((s, i) => [i, s])) },
});
const data = (current: object, past: object = {}): AppDataV3 => ({
  schemaVersion: 3,
  currentCycle: { id: 'now', startedAt: '2026-10-05T08:00:00', slots: { ...current } },
  archivedCycles: [{ id: 'past', startedAt: '2026-09-28T08:00:00', endedAt: '2026-10-05T08:00:00', slots: { ...past } }],
  bests: {},
  reportShownCycleIds: [],
});
const wholeDay = (index: number, extra: Partial<LoggedSet> = {}) =>
  Object.assign({}, ...days[index].exercises.map((exercise) => slot(exercise.id, Array.from({ length: 4 }, () => set('20', '10', extra)))));
const row = (d: AppDataV3, day: number, index: number, lang: 'en' | 'zh' = 'en', unit: 'kg' | 'lbs' = 'kg') => buildDayViews(d, days, lang, unit)[day].rows[index];

describe('day list', () => {
  it('has the five days with their set counts, 78 in the week', () => {
    const views = buildDayViews(data({}), days, 'en', 'kg');
    expect(views.map((view) => view.title)).toEqual(['Upper A', 'Lower A', 'Push and abs', 'Pull and abs', 'Lower B']);
    expect(views.map((view) => view.total).reduce((a, b) => a + b)).toBe(views.flatMap((view) => view.rows).reduce((sum, r) => sum + r.total, 0));
    expect(views[0].total).toBe(18);
    expect(buildDayViews(data({}), days, 'zh', 'kg')[0].title).toBe('上肢 A');
  });

  it('says what is planned, and how it went last time', () => {
    expect(row(data({}), 0, 0).line).toBe('3 sets of 6–8');
    const past = slot('incline-db-press', [set('45', '7'), set('45', '6'), set('42.5', '8')]);
    expect(row(data({}, past), 0, 0).line).toBe('3 sets of 6–8, last 45 kg');
    expect(row(data({}, past), 0, 0, 'zh').line).toBe('3 组，每组 6–8 次，上次 45 kg');
    expect(row(data({}, past), 0, 0, 'en', 'lbs').line).toBe('3 sets of 6–8, last 99.2 lbs');
  });

  it('says when to go up, and counts reps for body weight', () => {
    const past = { ...slot('incline-db-press', [set('45', '8'), set('45', '8'), set('45', '8')]), ...slot('reverse-crunch-abs-a', [set('', '15'), set('', '12')]) };
    expect(row(data({}, past), 0, 0).line).toBe('3 sets of 6–8, go up to 47.5 kg');
    expect(row(data({}, past), 2, 4).line).toBe('3 sets of 10–15, last 15 reps');
  });

  it('counts the sets once it has started, and shows the top set when done', () => {
    const part = row(data(slot('incline-db-press', [set('45', '8'), set('45', '7')])), 0, 0);
    expect(part).toMatchObject({ line: '2 of 3 sets done', done: 2, total: 3, isDone: false });
    const done = row(data(slot('incline-db-press', [set('45', '8'), set('47.5', '6'), set('45', '7')])), 0, 0);
    expect(done).toMatchObject({ line: 'Done, top set 47.5 kg × 6', isDone: true });
    // Only ticked, nothing typed
    expect(row(data(slot('incline-db-press', [set('', ''), set('', ''), set('', '')])), 0, 0).line).toBe('Done');
  });

  it('names a swapped-in exercise and has no picture for it', () => {
    const swapped = row(data(slot('incline-db-press', [], 'incline-machine-press')), 0, 0);
    expect(swapped).toMatchObject({ name: 'Incline Machine Press', isSwapped: true, picture: null });
    expect(row(data({}), 0, 0)).toMatchObject({ name: 'Incline DB Press', isSwapped: false });
    expect(row(data({}), 0, 0).picture?.small).toBe('/stills/incline-db-press-s.webp');
  });
});

describe('the day the app opens on', () => {
  const start = (current: object) => startDayIndex(data(current), days, now);
  const recent = { updatedAt: '2026-10-07T17:30:00' };
  const yesterday = { updatedAt: '2026-10-06T17:30:00' };

  it('is day 1 in an empty week', () => expect(start({})).toBe(0));
  it('is the day being trained right now', () => expect(start({ ...wholeDay(0, yesterday), ...slot('rdl', [set('70', '8', recent)]) })).toBe(1));
  it('is the next day when the last one is done', () => expect(start(wholeDay(0, recent))).toBe(1));
  it('is the next day when the last one was left unfinished the day before', () => expect(start(slot('rdl', [set('70', '8', yesterday)]))).toBe(2));
  it('stays on an unfinished day whose time is unknown', () => expect(start(slot('rdl', [set('70', '8')]))).toBe(1));
  it('is the first open day once day 5 is done', () => expect(start({ ...wholeDay(0), ...wholeDay(4, recent) })).toBe(1));
  it('is the last day when the whole week is done', () => expect(start({ ...wholeDay(0), ...wholeDay(1), ...wholeDay(2), ...wholeDay(3), ...wholeDay(4) })).toBe(4));
});
