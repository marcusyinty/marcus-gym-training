import { describe, expect, it } from 'vitest';
import { uiTranslations } from '../data/translations';
import { setResultText, topSetText, weekDates } from './reportText';

const en = uiTranslations.en;
const zh = uiTranslations.zh;

describe('weekly report words, EN and 中文', () => {
  it('best set texts', () => {
    expect(topSetText({ kind: 'none' }, 'kg', en)).toBe('—');
    expect(topSetText({ kind: 'weight', weightText: '62.5', reps: 6 }, 'kg', zh)).toBe('62.5 kg × 6');
    expect(topSetText({ kind: 'weight', weightText: '135', reps: 0 }, 'lbs', en)).toBe('135 lbs');
    expect([topSetText({ kind: 'bodyweight', reps: 12 }, 'kg', en), topSetText({ kind: 'bodyweight', reps: 12 }, 'kg', zh)]).toEqual(['BW × 12', '自重 × 12']);
    expect([topSetText({ kind: 'ticked', sets: 1 }, 'kg', en), topSetText({ kind: 'ticked', sets: 3 }, 'kg', zh)]).toEqual(['1 set ✓', '3 组 ✓']);
  });

  it('names that used to be English only', () => {
    expect([en.reportBrand, zh.reportBrand]).toEqual(['MARCUS HYPERTROPHY', 'MARCUS 增肌站']);
    expect([en.dayPill(1), zh.dayPill(1)]).toEqual(['Day 1', '第 1 天']);
  });

  it('step 4 words: one set, last time, Max in the report, tag names and meanings', () => {
    expect([setResultText('60', '8', 'kg', en), setResultText('132.3', '', 'lbs', en), setResultText('', '12', 'kg', zh), setResultText('', '', 'kg', en), setResultText('', '', 'kg', zh)]).toEqual([
      '60 kg × 8', '132.3 lbs', '自重 × 12', 'done', '已完成',
    ]);
    expect([en.lastTimeLine('28 Sept', '60 kg × 8'), en.lastTimeLine(null, '60 kg × 8')]).toEqual(['Last (28 Sept): 60 kg × 8', 'Last: 60 kg × 8']);
    expect([zh.lastTimeLine('9月28日', '60 kg × 8'), zh.lastTimeLine(null, '60 kg × 8')]).toEqual(['上次（9月28日）：60 kg × 8', '上次：60 kg × 8']);
    expect([en.reportMaxOnSets([2]), en.reportMaxOnSets([1, 3])]).toEqual(['Max on set 2', 'Max on sets 1, 3']);
    expect([zh.reportMaxOnSets([2]), zh.reportMaxOnSets([1, 3])]).toEqual(['第 2 组到达极限', '第 1、3 组到达极限']);
    expect([en.tagNames, zh.tagNames]).toEqual([{ easy: 'Easy', good: 'Good', max: 'Max' }, { easy: '轻松', good: '刚好', max: '极限' }]);
    expect(en.tagHelp).toEqual({
      easy: 'I could have done 3 or more extra reps',
      good: 'I had 1 to 2 reps left',
      max: 'I was at my limit, I could not do another rep / had to stop',
    });
  });

  it('week dates', () => {
    const local = (d: number) => new Date(2026, 9, d, 12).toISOString();
    expect(weekDates({ id: 'w', startedAt: local(2), slots: {} }, 'zh', zh)).toBe('2026年10月2日 起');
    expect(weekDates({ id: 'w', startedAt: local(2), endedAt: local(4), slots: {} }, 'en', en)).toBe('2 Oct – 4 Oct 2026');
    expect(weekDates({ id: 'w', startedAt: 'bad', slots: {} }, 'en', en)).toBe('dates unknown');
  });
});
