import React, { useState } from 'react';
import { Language, uiTranslations } from '../../data/translations';
import { BodyData } from '../../lib/body';
import { AVERAGE_WINDOW, bodySummary, CHART_RANGES, ChartRange, dayNumber, inChartRange, movingAverage, WeightPoint, weightSeries } from '../../lib/bodyChart';
import { formatWeight, WeightUnit } from '../../lib/units';
import { formatLocalDay } from '../../lib/weeks';
import { Segmented } from '../panel/Segmented';
import { Chart, ChartPoint } from './Chart';

interface BodyChartProps {
  body: BodyData | undefined;
  lang: Language;
  unit: WeightUnit;
}

// Body weight over time: every entry as a dot and the average of the last seven entries as a line. The big number
// is the entry under the bead, at first the newest one.
export const BodyChart: React.FC<BodyChartProps> = ({ body, lang, unit }) => {
  const t = uiTranslations[lang];
  const [range, setRange] = useState<ChartRange>('90');
  const [pickedDay, setPickedDay] = useState<string | null>(null); // null: the newest
  const now = new Date();
  const thisYear = String(now.getFullYear());
  const dayText = (day: string) => formatLocalDay(day, lang, day.startsWith(thisYear));
  const withUnit = (weight: string) => `${weight} ${unit}`;

  const series = weightSeries(body, unit);
  if (series.length === 0) return <p className="chart-empty">{t.bodyChartEmpty}</p>;

  const averages = movingAverage(series.map(({ value }) => value));
  const hasAverage = series.length >= AVERAGE_WINDOW;
  const shown = inChartRange(series, range, now);
  const start = series.length - shown.length;
  const found = series.findIndex(({ day }) => day === pickedDay);
  const picked = found >= start ? found : series.length - 1;
  const readOf = (index: number) => {
    const average = averages[index];
    return t.bodyRead(dayText(series[index].day), average === null ? null : withUnit(formatWeight(average)));
  };
  const line = averages.flatMap((value, index): ChartPoint[] => (value === null ? [] : [{ at: dayNumber(series[index].day), value }]));
  const { sinceFirst, last30 } = bodySummary(series, now);
  const lightestFirst = [...shown].sort((a, b) => a.value - b.value);
  const ends = ([first, last]: WeightPoint[]): [string, string] => [dayText(first.day), dayText(last.day)];

  return (
    <>
      <p className="chart-read is-big">
        <b data-body-picked>{withUnit(series[picked].text)}</b>
        <span>{readOf(picked)}</span>
      </p>
      {series.length === 1 ? (
        <p className="chart-empty">{t.bodyChartOne}</p>
      ) : (
        <>
          <div className="chart-space">
            {shown.length < 2 ? (
              <p className="chart-empty">{t.bodyChartFew}</p>
            ) : (
              <Chart
                dots={series.map(({ day, value }) => ({ at: dayNumber(day), value }))}
                start={start}
                average={hasAverage ? line : undefined}
                picked={picked}
                onPick={(index) => setPickedDay(series[index].day)}
                ends={ends([shown[0], shown[shown.length - 1]])}
                label={t.bodyChartAria(t.bodyRangeAria[range], shown.length, ...ends([shown[0], shown[shown.length - 1]]), withUnit(lightestFirst[0].text), withUnit(lightestFirst[shown.length - 1].text))}
                readout={`${withUnit(series[picked].text)}. ${readOf(picked)}`}
              />
            )}
          </div>
          <Segmented label={t.bodyRangeLabel} value={range} options={CHART_RANGES.map((value) => ({ value, text: t.bodyRanges[value] }))} onChange={setRange} />
          <p className="chart-legend">
            <span>
              <i className="is-dot" />
              {t.bodyLegendEntries}
            </span>
            {hasAverage ? (
              <span>
                <i className="is-line" />
                {t.bodyLegendAverage}
              </span>
            ) : (
              t.bodyAverageLater
            )}
          </p>
          {sinceFirst && (
            <p className="chart-summary" data-body-summary>
              <span>{t.bodySinceFirst(dayText(sinceFirst.from.day), withUnit(sinceFirst.change))}</span>
              <span>{last30 ? t.bodyLast30(withUnit(last30.change), dayText(last30.from.day), dayText(last30.to.day)) : t.bodyLast30NotEnough}</span>
            </p>
          )}
        </>
      )}
    </>
  );
};
