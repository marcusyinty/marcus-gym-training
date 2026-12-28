// What the exercise screen shows for one slot, worked out from the saved data. Pure.
import { ExercisePicture, pictureOf } from '../data/stills';
import { exerciseTranslationsZh, Language, uiTranslations } from '../data/translations';
import type { EnrichedExercise } from '../types/workout';
import { parseSetsCount } from '../utils/parseSetsCount';
import { alternativesForSlot, performedExercise, performedExerciseIdIn, performedExerciseName } from './exerciseVariants';
import { exerciseIdForSlotId } from './exerciseIds';
import { lastTimeFor } from './lastTime';
import type { AppDataV3 } from './model';
import { setResultText } from './reportText';
import type { SetTag } from './store/reducer';
import { completedIndexes, previousBest, remarkForSlot, setDetails, setTags } from './store/selectors';
import { GoUpHint, goUpHint } from './suggest';
import { displayWeight, WeightUnit } from './units';
import { formatShortDay } from './weeks';

export interface SetView {
  index: number;
  isDone: boolean;
  result: string; // "60 × 8", "12 reps", "✓"; '' while not done
  tag?: SetTag;
}

export interface ExerciseView {
  slotId: string;
  exerciseId: string; // the exercise really done in the slot (its own, or a swapped-in alternative)
  name: string;
  note: string; // first line of the note
  cue: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  picture: ExercisePicture | null;
  canSwap: boolean;
  isSwapped: boolean;
  total: number;
  sets: SetView[];
  current: number | null; // the first set not done yet
  hint: GoUpHint | null;
  infoFor: (setIndex: number) => string; // how this set went last time, else the best set
}

export const buildExerciseView = (data: AppDataV3, slot: EnrichedExercise, lang: Language, unit: WeightUnit): ExerciseView => {
  const t = uiTranslations[lang];
  const exerciseId = performedExerciseIdIn(data.currentCycle, slot.id);
  const performed = performedExercise(slot, exerciseId);
  const zh = lang === 'zh' ? exerciseTranslationsZh[slot.id] : undefined;
  const total = parseSetsCount(slot.sets);
  const done = completedIndexes(data, slot.id);
  const details = setDetails(data, slot.id);
  const tags = setTags(data, slot.id);

  const sets = Array.from({ length: total }, (_, index): SetView => {
    const isDone = done.includes(index);
    const set = details[index];
    const weight = set ? displayWeight(set.weight.trim(), set.unit, unit) : '';
    const reps = set?.reps.trim() ?? '';
    const result = !isDone ? '' : weight && reps ? `${weight} × ${reps}` : weight ? `${weight} ${unit}` : reps ? `${reps} ${t.repsWord}` : '✓';
    return { index, isDone, result, tag: tags[index] };
  });

  const last = lastTimeFor(data, slot.id, unit);
  const best = previousBest(data, slot.id);
  const infoFor = (setIndex: number): string => {
    const lastSet = last?.sets[setIndex];
    if (last && lastSet) return t.lastTimeLine(formatShortDay(last.date, lang), setResultText(lastSet.weight, lastSet.reps, unit, t));
    if (best && (best.weight || best.reps)) return t.bestLine(setResultText(displayWeight(best.weight, best.unit, unit), best.reps, unit, t));
    return '';
  };

  return {
    slotId: slot.id,
    exerciseId,
    name: performedExerciseName(slot, exerciseId, lang),
    note: remarkForSlot(data, slot.id).split('\n')[0].trim(),
    cue: performed.isAlternative ? performed.coachingCue : zh?.coachingCue ?? performed.coachingCue,
    primaryMuscles: zh?.primaryMuscles ?? slot.primaryMuscles,
    secondaryMuscles: zh?.secondaryMuscles ?? slot.secondaryMuscles,
    picture: pictureOf(performed.media),
    canSwap: alternativesForSlot(slot.id).length > 0,
    isSwapped: exerciseId !== exerciseIdForSlotId(slot.id),
    total,
    sets,
    current: sets.find((set) => !set.isDone)?.index ?? null,
    hint: goUpHint(data, slot, unit),
    infoFor,
  };
};
