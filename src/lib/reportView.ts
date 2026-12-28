// What the weekly report shows for one week, in words. The screen and the saved image use the same.
import { dayText } from '../data/dayText';
import type { Language, UiTranslations } from '../data/translations';
import type { EnrichedWorkoutDay } from '../types/workout';
import { performedExerciseName } from './exerciseVariants';
import type { Cycle } from './model';
import { topSetText, weekDates } from './reportText';
import { progressOfCycle } from './store/selectors';
import type { WeightUnit } from './units';
import { buildWeeklyReport } from './weeklyReport';

export interface ReportDayView {
  id: string;
  number: number;
  title: string;
  done: number;
  total: number;
  rows: { id: string; name: string; top: string; isTicked: boolean; max: string | null }[]; // none for a day not started
}

export interface ReportView {
  title: string; // "Week 4"
  dates: string;
  isEmpty: boolean;
  isComplete: boolean;
  headline: { value: number; text: (value: number) => string; label: string }; // the weight moved; without any, the sets
  totals: { label: string; done: number; total: number }[];
  shares: number[]; // of every day, 0 to 1
  days: ReportDayView[];
}

export const buildReportView = (cycle: Cycle, weekNumber: number, days: EnrichedWorkoutDay[], lang: Language, unit: WeightUnit, t: UiTranslations): ReportView => {
  const report = buildWeeklyReport(cycle, days, unit);
  const { perDay } = progressOfCycle(cycle, days);
  const dayViews = days.map((day, dayIndex): ReportDayView => {
    const { exercises } = report.days[dayIndex];
    const isStarted = exercises.some(({ top }) => top.kind !== 'none');
    return {
      id: day.id,
      number: day.dayNumber,
      title: dayText[day.id].title[lang],
      done: perDay[day.id].completed,
      total: perDay[day.id].total,
      rows: (isStarted ? day.exercises : []).map((slot, index) => {
        const { top, performedExerciseId, maxSets } = exercises[index];
        return {
          id: slot.id,
          name: performedExerciseName(slot, performedExerciseId, lang),
          top: topSetText(top, unit, t),
          isTicked: top.kind !== 'none',
          max: maxSets.length > 0 ? t.reportMaxOnSets(maxSets) : null,
        };
      }),
    };
  });
  const volume = Math.round(report.totalVolume);
  return {
    title: t.weekLabel(weekNumber),
    dates: weekDates(cycle, lang, t),
    isEmpty: report.tickedSets === 0,
    isComplete: report.completedSets === report.totalSets,
    headline:
      volume > 0
        ? { value: volume, text: (value) => `${value.toLocaleString('en-US')} ${unit}`, label: t.finishVolume }
        : { value: report.tickedSets, text: String, label: t.finishSets },
    totals: [
      { label: t.finishSets, done: report.completedSets, total: report.totalSets },
      { label: t.reportDays, done: report.completedDays, total: report.totalDays },
      { label: t.reportExercises, done: report.doneExercises, total: report.totalExercises },
    ],
    shares: dayViews.map(({ done, total }) => (total > 0 ? done / total : 0)),
    days: dayViews,
  };
};
