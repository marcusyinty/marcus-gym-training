// What the next set starts with, and when it is time for more weight. Pure, so the exercise screen, the day
// list and the tests agree. Nothing here is saved: a suggestion becomes data only when the set is logged.
import { parseSetsCount } from '../utils/parseSetsCount';
import { lastTimeFor } from './lastTime';
import type { AppDataV3 } from './model';
import { completedIndexes, previousBest, setDetails } from './store/selectors';
import { displayWeight, formatWeight, parseNumber, WeightUnit } from './units';

export interface SlotPlan {
  id: string;
  sets: string; // "3" or "2–3"
  reps: string; // "6–8", "8–10/leg", "12–16 total"
}

// The numbers in a reps text; 8 to 12 when it has none
export const repRange = (reps: string): { low: number; high: number } => {
  const numbers = (reps.match(/\d+/g) ?? []).map(Number);
  return numbers.length > 0 ? { low: numbers[0], high: numbers[numbers.length - 1] } : { low: 8, high: 12 };
};

// One step on the weight ruler
export const weightStep = (unit: WeightUnit): number => (unit === 'kg' ? 2.5 : 5);

export interface Suggestion {
  weight: string; // in the unit asked for; '' means body weight, or nothing known yet
  reps: string;
  // typed: this set's own numbers; lastTime: the same set last time; lastSet: the set just done this week
  from: 'typed' | 'lastTime' | 'lastSet' | 'best' | 'start';
}

interface Numbers {
  weight: string;
  reps: string;
}

const isKnown = (set: Numbers | undefined): set is Numbers => set !== undefined && (set.weight !== '' || set.reps !== '');
// Weights are shown with one decimal once converted, so a hair of difference is the same weight
const sameWeight = (a: string, b: string) => Math.abs((parseNumber(a) ?? 0) - (parseNumber(b) ?? 0)) < 0.06;

// The value at `index`, else the closest one before it, else the closest one after it
const nearest = <T>(byIndex: Record<number, T>, index: number): T | undefined => {
  const indexes = Object.keys(byIndex).map(Number).sort((a, b) => a - b);
  const before = indexes.filter((i) => i <= index).pop();
  const found = before ?? indexes[0];
  return found === undefined ? undefined : byIndex[found];
};

export const suggestSet = (data: AppDataV3, slot: SlotPlan, setIndex: number, unit: WeightUnit): Suggestion => {
  const details = setDetails(data, slot.id);
  const done = completedIndexes(data, slot.id);
  const shown = (index: number): Numbers | undefined => {
    const set = details[index];
    return set && { weight: displayWeight(set.weight.trim(), set.unit, unit), reps: set.reps.trim() };
  };
  const { low } = repRange(slot.reps);

  // Without this set's own numbers: last time while the week goes the same way, then the set just done, ...
  const other = (): Suggestion => {
    const doneSets = Object.fromEntries(done.filter((i) => i !== setIndex).map((i) => [i, shown(i)] as const).filter(([, set]) => isKnown(set))) as Record<number, Numbers>;
    const last = lastTimeFor(data, slot.id, unit)?.sets ?? {};
    const followsLastTime = Object.entries(doneSets).every(([i, set]) => last[Number(i)] !== undefined && sameWeight(set.weight, last[Number(i)].weight));
    const lastSet = nearest(last, setIndex);
    if (followsLastTime && isKnown(lastSet)) return { weight: lastSet.weight, reps: lastSet.reps || String(low), from: 'lastTime' };
    const justDone = nearest(doneSets, setIndex);
    if (justDone) return { weight: justDone.weight, reps: justDone.reps || String(low), from: 'lastSet' };
    const best = previousBest(data, slot.id);
    if (best && isKnown(best)) return { weight: displayWeight(best.weight, best.unit, unit), reps: best.reps || String(low), from: 'best' };
    return { weight: '', reps: String(low), from: 'start' };
  };

  const own = shown(setIndex);
  if (!isKnown(own)) return other();
  // A logged set is shown as it is: no weight means body weight. On a set that was only typed (never ticked),
  // the missing half is filled in.
  const isDone = done.includes(setIndex);
  return {
    weight: own.weight !== '' || isDone ? own.weight : other().weight,
    reps: own.reps !== '' ? own.reps : other().reps,
    from: 'typed',
  };
};

export interface GoUpHint {
  weight: string; // in the unit asked for
  reps: number; // the low end of the range: with more weight the reps start again there
  reached: number; // the top of the range, reached on every set last time
}

const nextWeight = (weight: number, unit: WeightUnit): number => {
  const step = weight >= (unit === 'kg' ? 100 : 200) ? weightStep(unit) * 2 : weightStep(unit);
  const isOn = (grid: number) => Math.abs(weight / grid - Math.round(weight / grid)) < 1e-6;
  if (isOn(weightStep(unit))) return weight + step;
  if (unit === 'kg' && isOn(2)) return weight + 2; // dumbbells that come in 2 kg steps
  const next = Math.ceil(weight / step) * step;
  return next - weight < step / 2 ? next + step : next;
};

// Time for more weight: last time every planned set reached the top of the rep range. Only before the first
// set of the week, so it never nags. null when there is nothing to say.
export const goUpHint = (data: AppDataV3, slot: SlotPlan, unit: WeightUnit): GoUpHint | null => {
  if (completedIndexes(data, slot.id).length > 0) return null;
  const last = Object.values(lastTimeFor(data, slot.id, unit)?.sets ?? {});
  const planned = Math.min(parseInt(slot.sets, 10) || 3, parseSetsCount(slot.sets));
  if (last.length < planned) return null;
  const { low, high } = repRange(slot.reps);
  const weights = last.map((set) => parseNumber(set.weight) ?? 0);
  if (weights.some((weight) => weight <= 0) || last.some((set) => (parseNumber(set.reps) ?? 0) < high)) return null;
  return { weight: formatWeight(nextWeight(Math.max(...weights), unit)), reps: low, reached: high };
};
