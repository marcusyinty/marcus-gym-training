// Short names of the training days, for the big titles. The full descriptions stay in the program
// (workoutProgram.ts) and its 中文 texts (translations.ts).
import type { Language } from './translations';

interface DayText {
  title: Record<Language, string>;
  muscles: Record<Language, string>;
}

export const dayText: Record<string, DayText> = {
  'day-1': { title: { en: 'Upper A', zh: '上肢 A' }, muscles: { en: 'Chest, lats, shoulders and arms', zh: '胸、背阔、肩和手臂' } },
  'day-2': { title: { en: 'Lower A', zh: '下肢 A' }, muscles: { en: 'Quads, hamstrings and calves', zh: '股四头、腘绳和小腿' } },
  'day-3': { title: { en: 'Push and abs', zh: '推 + 腹肌' }, muscles: { en: 'Chest, side delts, triceps and abs', zh: '胸、肩中束、三头和腹肌' } },
  'day-4': { title: { en: 'Pull and abs', zh: '拉 + 腹肌' }, muscles: { en: 'Back, rear delts, biceps, forearms and abs', zh: '背、肩后束、二头、前臂和腹肌' } },
  'day-5': { title: { en: 'Lower B', zh: '下肢 B' }, muscles: { en: 'Hamstrings, quads and lower back', zh: '腘绳、股四头和下背' } },
};
