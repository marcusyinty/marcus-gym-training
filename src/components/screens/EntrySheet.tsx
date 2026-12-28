import React, { FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { UiTranslations, uiTranslations } from '../../data/translations';
import { BodyData, BodyEntry, BodyProblem, displayBodyWeight, displayLength, lengthUnitFor, limitsIn, localDay } from '../../lib/body';
import type { WeightUnit } from '../../lib/units';
import { formatLocalDay } from '../../lib/weeks';
import { Panel, PanelProps } from '../panel/Panel';
import type { BodyActions } from './BodyScreen';
import { UnitField } from './UnitField';

interface EntrySheetProps extends PanelProps {
  day: string | null; // the entry to change, null for a new one
  body: BodyData | undefined;
  unit: WeightUnit;
  onSave: BodyActions['onSaveEntry'];
  onDelete: BodyActions['onDeleteEntry'];
}

type Measure = 'weight' | 'waist' | 'hips';
const MEASURES: Measure[] = ['weight', 'waist', 'hips'];

export const bodyFailure = (reason: string | undefined, t: UiTranslations): string =>
  reason === 'atCap' ? t.bodyAtCap : reason === 'savingOff' ? t.swapSavingOff : t.changeSaveFailed;

// "72.4 kg, waist 80 cm, hips 95 cm" in the unit shown now
const entryText = ({ weight, waist, hips }: BodyEntry, unit: WeightUnit, t: UiTranslations): string => {
  const length = lengthUnitFor(unit);
  const parts = [`${displayBodyWeight(weight, unit)} ${unit}`];
  if (waist) parts.push(t.bodyWaistShort(`${displayLength(waist, length)} ${length}`));
  if (hips) parts.push(t.bodyHipsShort(`${displayLength(hips, length)} ${length}`));
  return parts.join(', ');
};

// An entry is never overwritten without asking, and asked again when another tab changed it meanwhile
const Form: React.FC<EntrySheetProps> = ({ day, body, unit, lang, onSave, onDelete, onClose }) => {
  const t = uiTranslations[lang];
  const length = lengthUnitFor(unit);
  const [today] = useState(() => localDay(new Date()));
  // The entry as it was when the sheet opened
  const [original] = useState(() => (day === null ? undefined : body?.entries[day]));
  const [shown] = useState<Record<Measure, string>>(() => ({
    weight: original ? displayBodyWeight(original.weight, unit) : '',
    waist: original?.waist ? displayLength(original.waist, length) : '',
    hips: original?.hips ? displayLength(original.hips, length) : '',
  }));
  const [form, setForm] = useState({ ...shown, day: day ?? today });
  const [problems, setProblems] = useState<BodyProblem[]>([]);
  const [question, setQuestion] = useState<{ kind: 'replace'; existing: BodyEntry } | { kind: 'delete' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const weightRef = useRef<HTMLInputElement>(null);
  // In the same tap that opened it, or phones keep the keyboard closed
  useLayoutEffect(() => {
    if (day === null) weightRef.current!.focus({ preventScroll: true });
  }, []);

  const save = (agreedToReplace?: BodyEntry) => {
    setError(null);
    setQuestion(null);
    const result = onSave({
      ...form,
      unit,
      ...(day !== null &&
        original && {
          previousDay: day,
          original,
          unchanged: MEASURES.filter((field) => form[field] === shown[field]),
          // Changed in place: what was loaded is what gets replaced
          expected: form.day === day ? original : undefined,
        }),
      ...(agreedToReplace && { expected: agreedToReplace }),
    });
    if (result.ok) {
      onClose();
      return;
    }
    setProblems(result.reason === 'invalid' ? result.problems : []);
    if (result.reason === 'exists') setQuestion({ kind: 'replace', existing: result.existing });
    else if (result.reason === 'invalid') {
      const field = formRef.current!.elements.namedItem(result.problems[0].field);
      if (field instanceof HTMLElement) field.focus();
    } else setError(bodyFailure(result.reason, t));
  };
  const remove = () => {
    const result = onDelete(day!);
    if (result.ok) onClose();
    else {
      setQuestion(null);
      setError(bodyFailure(result.reason, t));
    }
  };

  const problemWith = (field: 'day' | Measure): string | null => {
    const found = problems.find((problem) => problem.field === field);
    if (!found) return null;
    if (found.problem !== 'outOfRange') return t.bodyProblem[found.problem];
    const fieldUnit = found.field === 'weight' ? unit : length;
    return t.bodyProblem.outOfRange(found.field, ...limitsIn(found.field, fieldUnit), fieldUnit);
  };
  const field = (name: 'day' | Measure) => ({
    name,
    value: form[name],
    problem: problemWith(name),
    onChange: (event: FormEvent<HTMLInputElement>) => {
      setForm({ ...form, [name]: event.currentTarget.value });
      setQuestion(null);
    },
  });
  const asked = formatLocalDay(question?.kind === 'delete' ? day! : form.day, lang);

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <UnitField {...field('weight')} ref={weightRef} label={t.bodyWeight} unit={unit} inputMode="decimal" />
      <div className="pair">
        <UnitField {...field('waist')} label={t.bodyWaist} hint={t.bodyOptional} unit={length} inputMode="decimal" />
        <UnitField {...field('hips')} label={t.bodyHips} hint={t.bodyOptional} unit={length} inputMode="decimal" />
      </div>
      <UnitField {...field('day')} label={t.bodyDate} type="date" max={today} />
      {error && (
        <p role="alert" className="notice is-problem">
          <TriangleAlert />
          {error}
        </p>
      )}
      {question ? (
        <div role="alert" className="question">
          <p>
            <b>{question.kind === 'replace' ? t.bodyReplaceQuestion(asked) : t.bodyDeleteQuestion(asked)}</b>{' '}
            {question.kind === 'replace' && t.bodyReplaceHas(entryText(question.existing, unit, t))}
          </p>
          <div className="pair">
            <button type="button" className="side-button" onClick={() => setQuestion(null)}>
              {t.cancel}
            </button>
            {question.kind === 'replace' ? (
              <button type="button" className="main-button is-small" onClick={() => save(question.existing)} data-body-replace data-careful>
                {t.bodyReplace}
              </button>
            ) : (
              <button type="button" className="side-button is-danger" onClick={remove} data-body-delete-confirm data-careful>
                {t.bodyDelete}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="sheet-buttons">
          <button type="submit" className="main-button is-small" data-body-save>
            {t.bodySave}
          </button>
          {day !== null && (
            <button type="button" className="side-button is-danger" onClick={() => setQuestion({ kind: 'delete' })} data-body-delete>
              {t.bodyDelete}
            </button>
          )}
        </div>
      )}
    </form>
  );
};

export const EntrySheet: React.FC<EntrySheetProps> = (props) => {
  const { day, body, unit, onSave, onDelete, ...panel } = props;
  const t = uiTranslations[panel.lang];
  return (
    <Panel {...panel} kind="sheet" title={day === null ? t.bodyAddEntry : t.bodyEditEntry}>
      <Form {...props} />
    </Panel>
  );
};
