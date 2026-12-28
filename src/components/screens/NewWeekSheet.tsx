import React, { useLayoutEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { uiTranslations } from '../../data/translations';
import type { StartWeekResult } from '../../lib/store/appDataStore';
import { Panel, PanelProps } from '../panel/Panel';

interface NewWeekSheetProps extends PanelProps {
  weekNumber: number;
  tickedSets: number;
  onConfirm: () => StartWeekResult; // the app itself moves on to the new week
}

const Question: React.FC<NewWeekSheetProps> = ({ weekNumber, tickedSets, onConfirm, lang, onClose }) => {
  const t = uiTranslations[lang];
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // The safe choice
  useLayoutEffect(() => cancelRef.current!.focus({ preventScroll: true }), []);

  const confirm = () => {
    const result = onConfirm();
    if (result.ok || result.reason === 'alreadyStarted') return;
    setError(result.reason === 'empty' ? t.startNewWeekEmpty : result.reason === 'savingOff' ? t.startNewWeekSavingOff : t.startNewWeekFailed);
  };
  return (
    <>
      <p className="sheet-text">
        <b>{t.startNewWeekSummary(weekNumber, tickedSets)}</b> {t.startNewWeekText}
      </p>
      {error && (
        <p role="alert" className="notice is-problem">
          <TriangleAlert />
          {error}
        </p>
      )}
      <div className="pair">
        <button ref={cancelRef} type="button" className="side-button" onClick={onClose}>
          {t.cancel}
        </button>
        <button type="button" className="main-button is-small" onClick={confirm} disabled={error !== null} data-new-week-confirm data-careful>
          {t.startNewWeekButton}
        </button>
      </div>
    </>
  );
};

export const NewWeekSheet: React.FC<NewWeekSheetProps> = (props) => {
  const { weekNumber, tickedSets, onConfirm, ...panel } = props;
  return (
    <Panel {...panel} kind="sheet" title={uiTranslations[panel.lang].startNewWeekTitle}>
      <Question {...props} />
    </Panel>
  );
};
