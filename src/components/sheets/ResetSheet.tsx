import React from 'react';
import { uiTranslations } from '../../data/translations';
import { Panel, PanelProps } from '../panel/Panel';

interface ResetSheetProps extends PanelProps {
  dayNumber: number;
  onResetDay: () => void;
  onResetAll: () => void;
}

export const ResetSheet: React.FC<ResetSheetProps> = ({ dayNumber, onResetDay, onResetAll, ...panel }) => {
  const t = uiTranslations[panel.lang];
  return (
    <Panel {...panel} kind="sheet" title={t.resetModalTitle}>
      <p className="sheet-text">{t.resetModalText}</p>
      <div className="sheet-buttons">
        <button type="button" className="side-button is-danger rise" onClick={onResetDay} data-reset="day" data-careful>
          {t.resetCurrentDayBtn(dayNumber)}
        </button>
        <button type="button" className="side-button is-danger rise" onClick={onResetAll} data-reset="all" data-careful>
          {t.resetAllDaysBtn}
        </button>
        <button type="button" className="main-button is-small rise" onClick={panel.onClose}>
          {t.cancel}
        </button>
      </div>
    </Panel>
  );
};
