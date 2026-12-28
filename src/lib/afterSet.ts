// What follows from logging a set: a rest or not, a new best, and what comes next. Pure.
import { Language, uiTranslations } from '../data/translations';
import type { EnrichedExercise, EnrichedWorkoutDay } from '../types/workout';
import { parseSetsCount } from '../utils/parseSetsCount';
import { performedExerciseIdIn, performedExerciseName } from './exerciseVariants';
import { logSetActions, SetToLog } from './logSet';
import type { AppDataV3 } from './model';
import { setResultText } from './reportText';
import { reduce } from './store/reducer';
import { completedIndexes, previousBest } from './store/selectors';
import { suggestSet } from './suggest';
import type { WeightUnit } from './units';

export interface LogOutcome {
  isTick: boolean; // the set was not done before; a correction starts no rest
  isNewBest: boolean; // an older best was beaten (the very first one is no news)
  completesExercise: boolean;
  completesDay: boolean;
}

const isDone = (data: AppDataV3, slot: EnrichedExercise) => completedIndexes(data, slot.id).length >= parseSetsCount(slot.sets);

export const logOutcome = (data: AppDataV3, day: EnrichedWorkoutDay, set: SetToLog, now: Date): LogOutcome => {
  const after = logSetActions(data, set).reduce((state, action) => reduce(state, action, { now }), data);
  const isTick = !completedIndexes(data, set.slotId).includes(set.setIndex);
  const oldBest = previousBest(data, set.slotId);
  return {
    isTick,
    isNewBest: isTick && oldBest !== undefined && previousBest(after, set.slotId) !== oldBest,
    completesExercise: isTick && isDone(after, day.exercises.find((slot) => slot.id === set.slotId)!),
    completesDay: isTick && day.exercises.every((slot) => isDone(after, slot)),
  };
};

// "Next: set 2 of 3, 60 kg × 8", or the next exercise when this one is finished; '' when the day is
export const nextUpText = (data: AppDataV3, day: EnrichedWorkoutDay, slotId: string, lang: Language, unit: WeightUnit): string => {
  const t = uiTranslations[lang];
  const at = day.exercises.findIndex((slot) => slot.id === slotId);
  const slot = day.exercises[at];
  if (!isDone(data, slot)) {
    const done = completedIndexes(data, slotId);
    let setIndex = 0;
    while (done.includes(setIndex)) setIndex += 1;
    const { weight, reps } = suggestSet(data, slot, setIndex, unit);
    return t.restNextSet(setIndex + 1, parseSetsCount(slot.sets), setResultText(weight, reps, unit, t));
  }
  const next = [...day.exercises.slice(at + 1), ...day.exercises.slice(0, at)].find((other) => !isDone(data, other));
  return next ? t.restNextExercise(performedExerciseName(next, performedExerciseIdIn(data.currentCycle, next.id), lang)) : '';
};
