import React from 'react';
import { PencilLine } from 'lucide-react';
import { uiTranslations } from '../../data/translations';
import { performedExerciseIdIn, performedExerciseName } from '../../lib/exerciseVariants';
import { buildExerciseView } from '../../lib/exerciseView';
import { lastTimeFor } from '../../lib/lastTime';
import type { AppDataV3 } from '../../lib/model';
import { setResultText } from '../../lib/reportText';
import { previousBest, remarkForSlot } from '../../lib/store/selectors';
import { strengthSeries } from '../../lib/strength';
import { displayWeight, WeightUnit } from '../../lib/units';
import { formatShortDay } from '../../lib/weeks';
import type { EnrichedExercise } from '../../types/workout';
import { AnatomyMap } from '../AnatomyMap';
import { Panel, PanelProps } from '../panel/Panel';
import { StrengthChart } from '../charts/StrengthChart';

interface DetailsSheetProps extends PanelProps {
  slot: EnrichedExercise;
  data: AppDataV3;
  unit: WeightUnit;
  onNote: () => void;
}

const Details: React.FC<DetailsSheetProps> = ({ slot, data, unit, lang, onNote }) => {
  const t = uiTranslations[lang];
  const view = buildExerciseView(data, slot, lang, unit);
  const last = lastTimeFor(data, slot.id, unit);
  const best = previousBest(data, slot.id);
  const note = remarkForSlot(data, slot.id);
  const series = strengthSeries(data, view.exerciseId, unit);

  return (
    <>
      {last && (
        <section className="rise" data-last-time>
          <h3>{t.detailsLast(formatShortDay(last.date, lang))}</h3>
          <ul className="last-sets">
            {Object.entries(last.sets).map(([index, set]) => (
              <li key={index}>
                <b>{setResultText(set.weight, set.reps, unit, t)}</b>
                <small>
                  {t.setTab(Number(index) + 1)}
                  {set.tag && <i>{t.tagNames[set.tag]}</i>}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}
      {best && (
        <section className="rise is-line" data-best>
          <h3>{t.detailsBest}</h3>
          <b>{setResultText(displayWeight(best.weight, best.unit, unit), best.reps, unit, t)}</b>
        </section>
      )}
      <section className="rise" data-strength>
        <h3>{series.kind === 'reps' && series.points.length > 0 ? t.strengthRepsTitle : t.strengthTitle}</h3>
        <StrengthChart key={`${view.exerciseId}-${unit}`} series={series} lang={lang} unit={unit} />
      </section>
      <section className="rise" data-note>
        <h3>{t.detailsNote}</h3>
        {note && <p className="note-text">{note}</p>}
        <button type="button" className="side-button" onClick={onNote} aria-haspopup="dialog">
          <PencilLine />
          {note ? t.detailsNoteEdit : t.detailsNoteAdd}
        </button>
      </section>
      <section className="rise">
        <h3>{t.detailsCue}</h3>
        <p>{view.cue || t.detailsNoCue}</p>
      </section>
      <section className="rise">
        <h3>{t.detailsMuscles}</h3>
        <p>
          {t.primaryTarget}: {view.primaryMuscles.join(lang === 'zh' ? '、' : ', ')}
        </p>
        {view.secondaryMuscles.length > 0 && (
          <p>
            {t.secondaryTarget}: {view.secondaryMuscles.join(lang === 'zh' ? '、' : ', ')}
          </p>
        )}
        <AnatomyMap primary={slot.primaryMuscleGroupIds} secondary={slot.secondaryMuscleGroupIds} lang={lang} hasLegend />
      </section>
    </>
  );
};

// Everything about one exercise that is not needed between two sets
export const DetailsSheet: React.FC<DetailsSheetProps> = (props) => {
  const { slot, data, unit, onNote, ...panel } = props;
  return (
    <Panel {...panel} kind="sheet" title={performedExerciseName(slot, performedExerciseIdIn(data.currentCycle, slot.id), panel.lang)}>
      <Details {...props} />
    </Panel>
  );
};
