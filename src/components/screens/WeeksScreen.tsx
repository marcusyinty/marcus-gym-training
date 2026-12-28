import React from 'react';
import { ChevronRight } from 'lucide-react';
import { uiTranslations } from '../../data/translations';
import type { AppDataV3 } from '../../lib/model';
import { buildReportView } from '../../lib/reportView';
import type { WeightUnit } from '../../lib/units';
import { pastWeeks } from '../../lib/weeks';
import type { EnrichedWorkoutDay } from '../../types/workout';
import { Panel, PanelProps } from '../panel/Panel';
import { Barbell } from './Barbell';

interface WeeksScreenProps extends PanelProps {
  data: AppDataV3;
  days: EnrichedWorkoutDay[];
  unit: WeightUnit;
  savingDisabled: boolean; // the saved data can't be read, so neither can the real history
  onOpenWeek: (index: number) => void; // in data.archivedCycles
  onMove: (amount: number) => void;
}

const List: React.FC<WeeksScreenProps> = ({ data, days, unit, savingDisabled, lang, onOpenWeek }) => {
  const t = uiTranslations[lang];
  if (savingDisabled) return <p>{t.historyUnreadable}</p>;
  const weeks = pastWeeks(data).map((week, index) => ({ ...week, index }));
  if (weeks.length === 0) {
    return (
      <p>
        <b>{t.historyEmpty}</b> {t.historyEmptyHint}
      </p>
    );
  }
  return (
    <ul className="weeks">
      {weeks.reverse().map(({ cycle, number, index }) => {
        const { title, dates, headline, totals, shares } = buildReportView(cycle, number, days, lang, unit, t);
        return (
          <li key={`${index}-${cycle.id}`} className="rise">
            <button type="button" onClick={() => onOpenWeek(index)} data-past-week={number}>
              <b>{title}</b>
              <Barbell shares={shares} />
              <span>{dates}</span>
              <span>
                {headline.label !== totals[0].label && <strong>{headline.text(headline.value)}</strong>}
                {t.historyRowSets(totals[0].done)}
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export const WeeksScreen: React.FC<WeeksScreenProps> = (props) => {
  const { data, days, unit, savingDisabled, onOpenWeek, ...panel } = props;
  return (
    <Panel {...panel} kind="screen" title={uiTranslations[panel.lang].historyTitle}>
      <List {...props} />
    </Panel>
  );
};
