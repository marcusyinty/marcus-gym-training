// The totals on the finish screen of a training day.
import type { AppDataV3 } from './model';
import { cycleCompletedIndexes, cycleSetDetails, ProgramDay } from './store/selectors';
import type { WeightUnit } from './units';
import { buildWeeklyReport } from './weeklyReport';

export interface DaySummary {
  sets: number;
  volume: number; // in the unit asked for
  minutes: number | null; // from the first to the last set, null when that can't be told
}

const SHORTEST_MIN = 5;
const LONGEST_MIN = 4 * 60;
const LONGEST_BREAK_MIN = 90;

// The time comes from when the sets were saved. Only the latest sets without a long break between them count, and
// only a believable length: a set corrected at home in the evening must not turn into an eight-hour workout.
const minutesOf = (times: Date[]): number | null => {
  const [last, ...earlier] = times.map((time) => time.getTime() / 60_000).sort((a, b) => b - a);
  let first = last;
  for (const minute of earlier) {
    if (first - minute > LONGEST_BREAK_MIN) break;
    first = minute;
  }
  const length = Math.round(last - first);
  return length >= SHORTEST_MIN && length <= LONGEST_MIN ? length : null;
};

export const daySummary = (data: AppDataV3, day: ProgramDay, unit: WeightUnit): DaySummary => {
  const cycle = data.currentCycle;
  let sets = 0;
  const times: Date[] = [];
  for (const { id } of day.exercises) {
    const details = cycleSetDetails(cycle, id);
    for (const index of cycleCompletedIndexes(cycle, id)) {
      sets += 1;
      const time = new Date(details[index]?.timestamp ?? NaN);
      if (!Number.isNaN(time.getTime())) times.push(time);
    }
  }
  return { sets, volume: buildWeeklyReport(cycle, [day], unit).totalVolume, minutes: minutesOf(times) };
};
