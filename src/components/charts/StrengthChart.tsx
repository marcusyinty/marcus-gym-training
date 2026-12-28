import React, { useState } from 'react';
import { Language, uiTranslations } from '../../data/translations';
import { setResultText } from '../../lib/reportText';
import type { StrengthPoint, StrengthSeries } from '../../lib/strength';
import { formatWeight, WeightUnit } from '../../lib/units';
import { Chart } from './Chart';

interface StrengthChartProps {
  series: StrengthSeries;
  lang: Language;
  unit: WeightUnit;
}

// One dot a week for an exercise's best set; the line above the chart reads out the week under the bead
export const StrengthChart: React.FC<StrengthChartProps> = ({ series, lang, unit }) => {
  const t = uiTranslations[lang];
  const { kind, points } = series;
  const [picked, setPicked] = useState<number | null>(null); // null: the newest week
  if (points.length === 0) return <p className="chart-empty">{t.strengthEmpty}</p>;

  const last = points.length - 1;
  const at = Math.min(picked ?? last, last);
  const resultOf = ({ weight, reps }: StrengthPoint) => (kind === 'weight' ? setResultText(weight, String(reps), unit, t) : `${reps} ${t.repsWord}`);
  const readOf = ({ week, value }: StrengthPoint) => t.strengthRead(week, kind === 'weight' ? `${formatWeight(Math.round(value))} ${unit}` : null);
  return (
    <>
      <p className="chart-read">
        <b>{resultOf(points[at])}</b>
        <span>{readOf(points[at])}</span>
      </p>
      {points.length === 1 ? (
        <p className="chart-empty">{t.strengthOne}</p>
      ) : (
        <>
          <Chart
            dots={points.map(({ week, value }) => ({ at: week, value }))}
            picked={at}
            onPick={setPicked}
            ends={[t.weekLabel(points[0].week), t.weekLabel(points[last].week)]}
            label={t.strengthAria(resultOf(points[0]), resultOf(points[last]), points.length)}
            readout={`${resultOf(points[at])}. ${readOf(points[at])}`}
          />
          <p className="chart-help">{t.strengthHelp}</p>
        </>
      )}
    </>
  );
};
