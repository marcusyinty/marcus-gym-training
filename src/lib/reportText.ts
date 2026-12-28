// The words of the weekly report in the chosen language (EN or 中文). Pure, so both languages are tested.
import type { Language, UiTranslations } from '../data/translations';
import { Cycle } from './model';
import { WeightUnit } from './units';
import { TopSet } from './weeklyReport';
import { formatDay, formatDayRange } from './weeks';

// "28 Sept – 4 Oct 2026" for a finished week, "since 28 Sept 2026" for the current one
export const weekDates = (cycle: Cycle, lang: Language, t: UiTranslations): string => {
  if (cycle.endedAt) return formatDayRange(cycle.startedAt, cycle.endedAt, lang) ?? t.weekDatesUnknown;
  const start = formatDay(cycle.startedAt, lang);
  return start ? t.weekSince(start) : t.weekDatesUnknown;
};

// The best ticked set as text: "62.5 kg × 6", "BW × 12" / "自重 × 12", "3 sets ✓", or "—" when nothing was ticked
export const topSetText = (top: TopSet, unit: WeightUnit, t: UiTranslations): string => {
  switch (top.kind) {
    case 'none':
      return '—';
    case 'ticked':
      return t.reportSetsTicked(top.sets);
    case 'bodyweight':
      return `${t.bodyweightShort} × ${top.reps}`;
    case 'weight':
      return top.reps > 0 ? `${top.weightText} ${unit} × ${top.reps}` : `${top.weightText} ${unit}`;
  }
};

// One set as text, weight already in `unit`: "60 kg × 8", "60 kg", "BW × 12" / "自重 × 12", or "done" / "已完成"
export const setResultText = (weight: string, reps: string, unit: WeightUnit, t: UiTranslations): string => {
  if (weight !== '') return reps !== '' ? `${weight} ${unit} × ${reps}` : `${weight} ${unit}`;
  return reps !== '' ? `${t.bodyweightShort} × ${reps}` : t.setResultTicked;
};
