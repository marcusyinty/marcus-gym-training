import React, { useState } from 'react';
import { Check, Dumbbell, TriangleAlert } from 'lucide-react';
import { pictureOf } from '../../data/stills';
import { uiTranslations } from '../../data/translations';
import { performedExercise, performedExerciseName } from '../../lib/exerciseVariants';
import type { SwapResult } from '../../lib/store/appDataStore';
import type { SwapOptions } from '../../lib/store/swap';
import type { EnrichedExercise } from '../../types/workout';
import { Panel, PanelProps } from '../panel/Panel';

interface SwapSheetProps extends PanelProps {
  slot: EnrichedExercise; // the program's exercise for this slot
  options: SwapOptions; // from the newest data
  onSwap: (to: string) => SwapResult;
}

// Which exercise a slot does this week: the program's own first, then its alternatives. Logged sets block a swap;
// typed values are cleared only after a question. When another tab changed things meanwhile the sheet closes and
// the page shows the newest data (with a notice).
const Choices: React.FC<SwapSheetProps> = ({ slot, options, onSwap, lang, onClose }) => {
  const t = uiTranslations[lang];
  const [confirmTo, setConfirmTo] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isBlocked = options.blockedBy === 'hasTickedSets';
  const nameOf = (exerciseId: string) => performedExerciseName(slot, exerciseId, lang);

  const swapTo = (to: string) => {
    const result = onSwap(to);
    if (result.ok || result.reason === 'weekChanged' || result.reason === 'changedElsewhere') {
      onClose();
      return;
    }
    setConfirmTo(null);
    const texts: Partial<Record<typeof result.reason, string>> = {
      hasTickedSets: t.swapBlockedTicked,
      savingOff: t.swapSavingOff,
      notAllowed: t.swapNotAllowed,
      sameExercise: t.swapSame,
    };
    setMessage(texts[result.reason] ?? t.changeSaveFailed);
  };

  const notice = isBlocked ? t.swapBlockedTicked : message;
  if (confirmTo) {
    return (
      <div className="sheet-buttons" data-swap-confirm>
        <p className="sheet-text">{t.swapConfirmClear}</p>
        <button type="button" className="main-button is-small" onClick={() => swapTo(confirmTo)}>
          {t.swapConfirmButton}
        </button>
        <button type="button" className="side-button" onClick={() => setConfirmTo(null)}>
          {t.cancel}
        </button>
      </div>
    );
  }
  return (
    <>
      {notice && (
        <p role="alert" className="notice is-problem" data-swap-message>
          <TriangleAlert />
          {notice}
        </p>
      )}
      <ul className="swap-choices">
        {options.choices.map((exerciseId, index) => {
          const isCurrent = exerciseId === options.current;
          const picture = pictureOf(performedExercise(slot, exerciseId).media);
          return (
            <li key={exerciseId} className="rise">
              <button
                type="button"
                disabled={isCurrent || isBlocked}
                aria-current={isCurrent ? 'true' : undefined}
                data-swap-choice={exerciseId}
                onClick={() => {
                  setMessage(null);
                  if (options.hasTypedValues) setConfirmTo(exerciseId);
                  else swapTo(exerciseId);
                }}
              >
                <span className="swap-picture">
                  {picture ? <img src={picture.small} alt="" style={{ objectPosition: `50% ${picture.focus * 100}%`, scale: String(picture.zoom) }} /> : <Dumbbell />}
                </span>
                <span>
                  <b>{nameOf(exerciseId)}</b>
                  <small>{index === 0 ? t.swapProgramExercise : t.swapAlternative}</small>
                </span>
                {isCurrent && (
                  <span className="swap-now">
                    <Check strokeWidth={4} />
                    <span className="sr-only">{t.swapCurrent}</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};

export const SwapSheet: React.FC<SwapSheetProps> = (props) => {
  const { slot, options, onSwap, ...panel } = props;
  return (
    <Panel {...panel} kind="sheet" title={uiTranslations[panel.lang].swapTitle}>
      <Choices {...props} />
    </Panel>
  );
};
