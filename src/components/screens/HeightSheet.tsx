import React, { useLayoutEffect, useRef, useState } from 'react';
import { uiTranslations } from '../../data/translations';
import { displayLength, LengthValue, lengthUnitFor, limitsIn } from '../../lib/body';
import type { WeightUnit } from '../../lib/units';
import { Panel, PanelProps } from '../panel/Panel';
import type { BodyActions } from './BodyScreen';
import { bodyFailure } from './EntrySheet';
import { UnitField } from './UnitField';

interface HeightSheetProps extends PanelProps {
  height: LengthValue | undefined;
  unit: WeightUnit;
  onSave: BodyActions['onSetHeight'];
}

const Form: React.FC<HeightSheetProps> = ({ height, unit, lang, onSave, onClose }) => {
  const t = uiTranslations[lang];
  const length = lengthUnitFor(unit);
  const [text, setText] = useState(height ? displayLength(height, length) : '');
  const [problem, setProblem] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => inputRef.current!.focus({ preventScroll: true }), []);

  const save = (next: string) => {
    const result = onSave(next);
    if (result.ok) onClose();
    else if (result.reason === 'notNumber') setProblem(t.bodyProblem.notNumber);
    else if (result.reason === 'outOfRange') setProblem(t.bodyProblem.outOfRange('height', ...limitsIn('height', length), length));
    else setProblem(bodyFailure(result.reason, t));
  };
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(text);
      }}
    >
      <UnitField ref={inputRef} label={t.bodyHeight} unit={length} inputMode="decimal" value={text} problem={problem} onChange={(event) => setText(event.target.value)} />
      <div className="pair">
        <button type="button" className={height ? 'side-button is-danger' : 'side-button'} onClick={() => (height ? save('') : onClose())} data-height-remove={height ? '' : undefined}>
          {height ? t.bodyRemove : t.cancel}
        </button>
        <button type="submit" className="main-button is-small" data-height-save>
          {t.remarkSave}
        </button>
      </div>
    </form>
  );
};

export const HeightSheet: React.FC<HeightSheetProps> = (props) => {
  const { height, unit, onSave, ...panel } = props;
  return (
    <Panel {...panel} kind="sheet" title={uiTranslations[panel.lang].bodyHeight}>
      <Form {...props} />
    </Panel>
  );
};
