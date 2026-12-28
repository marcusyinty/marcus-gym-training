// What the five day pages show, worked out from the saved data. Pure, so every line is tested.
import { dayText } from '../data/dayText';
import { ExercisePicture, pictureOf } from '../data/stills';
import { dayTranslationsZh, Language, uiTranslations, UiTranslations } from '../data/translations';
import type { EnrichedExercise, EnrichedWorkoutDay } from '../types/workout';
import { parseSetsCount } from '../utils/parseSetsCount';
import { exerciseIdForSlotId } from './exerciseIds';
import { performedExercise, performedExerciseIdIn, performedExerciseName } from './exerciseVariants';
import { lastTimeFor, LastTimeSet } from './lastTime';
import type { AppDataV3 } from './model';
import { topSetText } from './reportText';
import { completedIndexes, cycleProgress, setDetails } from './store/selectors';
import { goUpHint } from './suggest';
import { parseNumber, WeightUnit } from './units';
import { buildWeeklyReport } from './weeklyReport';

export interface RowView {
  slotId: string;
  name: string;
  line: string;
  done: number;
  total: number;
  isDone: boolean;
  isSwapped: boolean;
  picture: ExercisePicture | null;
}

export interface DayView {
  id: string;
  number: number;
  title: string;
  muscles: string;
  description: string;
  done: number;
  total: number;
  rows: RowView[];
}

// The heaviest set of last time ("45 kg"), or its most reps without weight ("15 reps")
const lastTopText = (sets: LastTimeSet[], unit: WeightUnit, t: UiTranslations): string | null => {
  const heaviest = Math.max(0, ...sets.map((set) => parseNumber(set.weight) ?? 0));
  if (heaviest > 0) return `${sets.find((set) => parseNumber(set.weight) === heaviest)!.weight} ${unit}`;
  const reps = Math.max(0, ...sets.map((set) => parseNumber(set.reps) ?? 0));
  return reps > 0 ? `${reps} ${t.repsWord}` : null;
};

const rowLine = (data: AppDataV3, day: EnrichedWorkoutDay, slot: EnrichedExercise, unit: WeightUnit, t: UiTranslations): string => {
  const total = parseSetsCount(slot.sets);
  const done = Math.min(completedIndexes(data, slot.id).length, total);
  if (done >= total) {
    const top = buildWeeklyReport(data.currentCycle, [{ ...day, exercises: [slot] }], unit).days[0].exercises[0].top;
    return top.kind === 'weight' || top.kind === 'bodyweight' ? t.rowDoneTop(topSetText(top, unit, t)) : t.rowDone;
  }
  if (done > 0) return t.rowPart(done, total);
  const plan = (extra?: string) => t.rowPlan(slot.sets, t.repsText(slot.reps), extra);
  const hint = goUpHint(data, slot, unit);
  if (hint) return plan(t.rowGoUp(`${hint.weight} ${unit}`));
  const last = lastTopText(Object.values(lastTimeFor(data, slot.id, unit)?.sets ?? {}), unit, t);
  return plan(last ? t.rowLast(last) : undefined);
};

export const buildDayViews = (data: AppDataV3, days: EnrichedWorkoutDay[], lang: Language, unit: WeightUnit): DayView[] => {
  const t = uiTranslations[lang];
  const { perDay } = cycleProgress(data, days);
  return days.map((day) => ({
    id: day.id,
    number: day.dayNumber,
    title: dayText[day.id].title[lang],
    muscles: dayText[day.id].muscles[lang],
    description: lang === 'zh' ? dayTranslationsZh[day.id].description : day.description,
    done: perDay[day.id].completed,
    total: perDay[day.id].total,
    rows: day.exercises.map((slot) => {
      const performedId = performedExerciseIdIn(data.currentCycle, slot.id);
      const total = parseSetsCount(slot.sets);
      const done = Math.min(completedIndexes(data, slot.id).length, total);
      return {
        slotId: slot.id,
        name: performedExerciseName(slot, performedId, lang),
        line: rowLine(data, day, slot, unit, t),
        done,
        total,
        isDone: done >= total,
        isSwapped: performedId !== exerciseIdForSlotId(slot.id),
        picture: pictureOf(performedExercise(slot, performedId).media),
      };
    }),
  }));
};

const STILL_TRAINING_MS = 8 * 60 * 60 * 1000;

// The day to open the app on: the one being trained right now, otherwise the one that comes next
export const startDayIndex = (data: AppDataV3, days: EnrichedWorkoutDay[], now: Date): number => {
  const { perDay } = cycleProgress(data, days);
  const isOpen = (index: number) => perDay[days[index].id].completed < perDay[days[index].id].total;
  const indexes = days.map((_, index) => index);
  const last = indexes.filter((index) => perDay[days[index].id].completed > 0).pop();
  if (last === undefined) return 0;
  const times = days[last].exercises
    .flatMap((slot) => Object.values(setDetails(data, slot.id)))
    .map((set) => Date.parse(set.timestamp ?? ''))
    .filter((time) => !Number.isNaN(time));
  const isTraining = times.length === 0 || now.getTime() - Math.max(...times) < STILL_TRAINING_MS;
  if (isOpen(last) && isTraining) return last;
  return indexes.find((index) => index > last && isOpen(index)) ?? indexes.find(isOpen) ?? last;
};
