import { describe, expect, it } from 'vitest';
import { uiTranslations } from '../data/translations';
import { getEnrichedWorkoutProgram, workoutProgram } from '../data/workoutProgram';
import { parseSetsCount } from '../utils/parseSetsCount';
import type { Cycle, LoggedSet } from './model';
import { buildReportView } from './reportView';

const days = getEnrichedWorkoutProgram(workoutProgram);
const done = (weight: string, reps: string, more: Partial<LoggedSet> = {}): LoggedSet => ({ weight, reps, unit: 'kg', done: true, ...more });
const slot = (slotId: string, sets: LoggedSet[], exerciseId = slotId): Cycle['slots'][string] => ({
  slotId,
  exerciseId,
  performedExerciseId: exerciseId,
  sets: Object.fromEntries(sets.map((set, index) => [index, set])),
});
const cycle = (slots: Cycle['slots'] = {}): Cycle => ({ id: 'w', startedAt: new Date(2026, 9, 2, 12).toISOString(), slots });
const view = (of: Cycle, lang: 'en' | 'zh' = 'en', unit: 'kg' | 'lbs' = 'kg') => buildReportView(of, 4, days, lang, unit, uiTranslations[lang]);

describe('buildReportView', () => {
  const started = cycle({
    'incline-db-press': slot('incline-db-press', [done('40', '10'), done('45', '8', { tag: 'max' })]),
    'lat-pulldown': slot('lat-pulldown', [done('', '12')]),
  });

  it('leads with the weight moved, in the unit shown', () => {
    const { title, dates, headline } = view(started);
    expect([title, dates]).toEqual(['Week 4', 'since 2 Oct 2026']);
    expect([headline.label, headline.text(headline.value)]).toEqual(['Total lifted', '760 kg']);
    const pounds = view(started, 'zh', 'lbs').headline;
    expect(pounds.text(pounds.value)).toBe('1,676 lbs');
  });

  it('leads with the sets when nothing had a weight', () => {
    const { headline } = view(cycle({ 'lat-pulldown': slot('lat-pulldown', [done('', '12'), done('', '10')]) }));
    expect([headline.label, headline.text(headline.value)]).toEqual(['Sets', '2']);
  });

  it('lists the exercises of a day once it has started, with best sets and Max', () => {
    const { days: views, totals, shares } = view(started);
    expect(views[0]).toMatchObject({ number: 1, title: 'Upper A', done: 3, total: 18 });
    expect(views[0].rows.slice(0, 3).map(({ name, top, isTicked, max }) => [name, top, isTicked, max])).toEqual([
      ['Incline DB Press', '45 kg × 8', true, 'Max on set 2'],
      ['Lat Pulldown', 'BW × 12', true, null],
      ['Machine Shoulder Press', '—', false, null],
    ]);
    expect(views.slice(1).every(({ rows }) => rows.length === 0)).toBe(true);
    expect(totals.map(({ done: of, total }) => `${of}/${total}`)).toEqual(['3/89', '0/5', '0/30']);
    expect(shares).toEqual([3 / 18, 0, 0, 0, 0]);
  });

  it('knows an empty week and a complete one', () => {
    expect(view(cycle())).toMatchObject({ isEmpty: true, isComplete: false });
    const all = Object.fromEntries(
      days.flatMap((day) => day.exercises).map((exercise) => [exercise.id, slot(exercise.id, Array.from({ length: parseSetsCount(exercise.sets) }, () => done('20', '10')))])
    );
    expect(view(cycle(all))).toMatchObject({ isEmpty: false, isComplete: true, shares: [1, 1, 1, 1, 1] });
  });
});
