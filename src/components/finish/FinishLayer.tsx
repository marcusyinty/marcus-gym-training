import React, { useLayoutEffect, useRef } from 'react';
import { Language, uiTranslations } from '../../data/translations';
import { useFocusTrip } from '../../hooks/useFocusTrip';
import { useLast } from '../../hooks/useLast';
import { useLayer } from '../../hooks/useLayer';
import type { DaySummary } from '../../lib/session';
import type { WeightUnit } from '../../lib/units';
import { createFinishStage, FinishStage, Total } from './finishStage';

export interface FinishedDay {
  number: number;
  summary: DaySummary;
  unit: WeightUnit; // of summary.volume
  isNewBest: boolean; // the very last set beat an older best (no rest follows it that could say so)
  isReportNext: boolean; // the whole week is done
}

interface FinishLayerProps {
  finished: FinishedDay | null;
  lang: Language;
  onClose: () => void;
}

export const FinishLayer: React.FC<FinishLayerProps> = ({ finished, lang, onClose }) => {
  const t = uiTranslations[lang];
  const shown = useLast(finished);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<FinishStage>(null);

  const totals: (Total & { name: string })[] = [];
  if (shown) {
    const { summary, unit } = shown;
    totals.push({ name: t.finishSets, value: summary.sets, text: String });
    if (summary.volume > 0) totals.push({ name: t.finishVolume, value: summary.volume, text: (value) => `${value.toLocaleString('en-US')} ${unit}` });
    if (summary.minutes !== null) totals.push({ name: t.finishTime, value: summary.minutes, text: t.finishMinutes });
  }
  const totalsRef = useRef(totals);
  totalsRef.current = totals;

  useLayoutEffect(() => {
    const stage = createFinishStage(rootRef.current!);
    stageRef.current = stage;
    return () => {
      stage.destroy();
      stageRef.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (finished) stageRef.current!.open(totalsRef.current);
    else stageRef.current!.close();
  }, [finished]);
  useFocusTrip(finished !== null, rootRef);
  useLayer(finished !== null, onClose);

  return (
    <div ref={rootRef} className="finish" role="dialog" aria-modal="true" aria-labelledby="finish-title" tabIndex={-1} inert={!finished}>
      <canvas aria-hidden="true" />
      <div className="finish-lights" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="finish-words">
        {shown?.isNewBest && <p className="finish-best">{t.newBest}</p>}
        <h2 id="finish-title">{t.finishTitle(shown?.number ?? 1)}</h2>
        <dl>
          {totals.map(({ name, value, text }) => (
            <div key={name}>
              <dt>{name}</dt>
              {/* The counting number is drawn by the stage; a screen reader gets the result */}
              <dd>
                <span className="finish-number" aria-hidden="true" />
                <span className="sr-only">{text(value)}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p>{t.finishLine}</p>
        <button type="button" className="main-button" onClick={onClose}>
          {shown?.isReportNext ? t.finishReport : t.finishBack}
        </button>
      </div>
    </div>
  );
};
