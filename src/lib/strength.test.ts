import { describe, expect, it } from 'vitest';
import type { AppDataV3, Cycle, LoggedSet } from './model';
import { strengthSeries } from './strength';

const slot = (slotId: string, performed: string, specs: [string, string, ('kg' | 'lbs')?, boolean?][]) => ({
  slotId,
  exerciseId: performed,
  performedExerciseId: performed,
  sets: Object.fromEntries(specs.map(([weight, reps, unit = 'kg', done = true], i) => [i, { weight, reps, unit, done } as LoggedSet])),
});
const week = (id: string, startedAt: string, ...slots: ReturnType<typeof slot>[]): Cycle => ({ id, startedAt, slots: Object.fromEntries(slots.map((s) => [s.slotId, s])) });
const dataWith = (past: Cycle[], now: Cycle): AppDataV3 => ({ schemaVersion: 3, currentCycle: now, archivedCycles: past, bests: {}, reportShownCycleIds: [] });

describe('strengthSeries', () => {
  it('one point per week: the best done set by estimated one-rep max, week numbers kept, skipped weeks left out', () => {
    const data = dataWith(
      [
        week('a', '2026-09-07T08:00:00.000Z', slot('leg-press', 'leg-press', [['100', '10'], ['110', '5'], ['200', '1', 'kg', false]])),
        week('b', '2026-09-14T08:00:00.000Z', slot('rdl', 'rdl', [['70', '8']])),
        week('c', '2026-09-21T08:00:00.000Z', slot('leg-press', 'leg-press', [['105', '10']]), slot('leg-press-lower-b', 'leg-press', [['110', '10']])),
      ],
      week('now', '2026-09-28T08:00:00.000Z', slot('leg-press', 'leg-press', [['120', '6']]))
    );
    const { kind, points } = strengthSeries(data, 'leg-press', 'kg');
    expect(kind).toBe('weight');
    expect(points.map((p) => [p.week, p.weight, p.reps, Math.round(p.value * 10) / 10])).toEqual([
      [1, '100', 10, 133.3],
      [3, '110', 10, 146.7],
      [4, '120', 6, 144],
    ]);
    expect(points[0].date).toBe('2026-09-07T08:00:00.000Z');
  });

  it('shows weights and estimates in the unit asked for', () => {
    const data = dataWith([], week('now', '2026-09-28T08:00:00.000Z', slot('rdl', 'rdl', [['60', '10']])));
    const [point] = strengthSeries(data, 'rdl', 'lbs').points;
    expect([point.weight, Math.round(point.value)]).toEqual(['132.3', 176]);
  });

  it('body-weight exercises count reps; once any week has a weight, only weeks with weights count', () => {
    const data = dataWith(
      [week('a', '2026-09-07T08:00:00.000Z', slot('decline-ab-crunch', 'decline-ab-crunch', [['', '12'], ['', '14']]))],
      week('now', '2026-09-28T08:00:00.000Z', slot('decline-ab-crunch', 'decline-ab-crunch', [['', '15']]))
    );
    expect(strengthSeries(data, 'decline-ab-crunch', 'kg')).toEqual({
      kind: 'reps',
      points: [
        { week: 1, date: '2026-09-07T08:00:00.000Z', value: 14, weight: '', reps: 14 },
        { week: 2, date: '2026-09-28T08:00:00.000Z', value: 15, weight: '', reps: 15 },
      ],
    });
    const mixed = dataWith(data.archivedCycles, week('now', '2026-09-28T08:00:00.000Z', slot('decline-ab-crunch', 'decline-ab-crunch', [['5', '12']])));
    expect(strengthSeries(mixed, 'decline-ab-crunch', 'kg').points.map((p) => p.week)).toEqual([2]);
  });

  it('is empty without done sets', () => {
    expect(strengthSeries(dataWith([], week('now', '2026-09-28T08:00:00.000Z')), 'rdl', 'kg')).toEqual({ kind: 'reps', points: [] });
  });
});
