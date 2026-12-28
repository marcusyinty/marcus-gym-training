// The strength line of one exercise: its best set of every week, in whichever slot it was done, compared by
// the same estimated one-rep max as the bests (Epley, see bestSet.ts). Exercises without weight count reps.
import { estimateOneRepMaxKg } from './bestSet';
import type { AppDataV3, Cycle } from './model';
import { convertWeight, displayWeight, parseNumber, WeightUnit } from './units';

export interface StrengthPoint {
  week: number; // the oldest saved week is 1
  date: string; // the week's start
  value: number; // estimated one-rep max in the unit asked for, or reps
  weight: string; // the set behind it, as shown; '' without weight
  reps: number;
}

export interface StrengthSeries {
  kind: 'weight' | 'reps';
  points: StrengthPoint[]; // oldest first; weeks without a done set are left out
}

const bestOf = (cycle: Cycle, exerciseId: string, week: number, unit: WeightUnit): { byWeight?: StrengthPoint; byReps?: StrengthPoint } => {
  const best: { byWeight?: StrengthPoint; byReps?: StrengthPoint } = {};
  for (const slot of Object.values(cycle.slots)) {
    if (slot.performedExerciseId !== exerciseId) continue;
    for (const set of Object.values(slot.sets)) {
      const reps = parseNumber(set.reps) ?? 0;
      if (!set.done || reps <= 0) continue;
      const estimate = estimateOneRepMaxKg(set);
      const point = { week, date: cycle.startedAt, reps };
      if (estimate !== null) {
        const value = convertWeight(estimate, 'kg', unit);
        if (!best.byWeight || value > best.byWeight.value) best.byWeight = { ...point, value, weight: displayWeight(set.weight.trim(), set.unit, unit) };
      } else if (!best.byReps || reps > best.byReps.value) best.byReps = { ...point, value: reps, weight: '' };
    }
  }
  return best;
};

export const strengthSeries = (data: AppDataV3, exerciseId: string, unit: WeightUnit): StrengthSeries => {
  const weeks = [...data.archivedCycles, data.currentCycle].map((cycle, index) => bestOf(cycle, exerciseId, index + 1, unit));
  const kind = weeks.some((week) => week.byWeight) ? 'weight' : 'reps';
  const points = weeks.map((week) => (kind === 'weight' ? week.byWeight : week.byReps)).filter((point): point is StrengthPoint => point !== undefined);
  return { kind, points };
};
