import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useOpenState } from '../../hooks/useOpenState';
import { displayBodyWeight, displayLength, lengthUnitFor, sortedDays } from '../../lib/body';
import type { BodyData } from '../../lib/body';
import type { BodyEntryRequest, BodyResult, HeightResult } from '../../lib/store/appDataStore';
import type { WeightUnit } from '../../lib/units';
import { formatLocalDay } from '../../lib/weeks';
import { BodyChart } from '../charts/BodyChart';
import { Panel, PanelProps } from '../panel/Panel';
import { EntrySheet } from './EntrySheet';
import { HeightSheet } from './HeightSheet';

export interface BodyActions {
  onSaveEntry: (request: BodyEntryRequest) => BodyResult;
  onDeleteEntry: (day: string) => { ok: boolean; reason?: 'savingOff' | 'saveFailed' };
  onSetHeight: (text: string) => HeightResult;
}

interface BodyScreenProps extends PanelProps, BodyActions {
  body: BodyData | undefined;
  unit: WeightUnit;
  onMove: (amount: number) => void;
}

const PAGE = 30;

interface ContentProps {
  body: BodyData | undefined;
  unit: WeightUnit;
  lang: Language;
  onEntry: (day: string) => void;
  onHeight: () => void;
}

const Content: React.FC<ContentProps> = ({ body, unit, lang, onEntry, onHeight }) => {
  const t = uiTranslations[lang];
  const length = lengthUnitFor(unit);
  const [shown, setShown] = useState(PAGE);
  const days = sortedDays(body);
  const height = body?.height;
  return (
    <>
      <section aria-label={t.bodyChartTitle} data-body-chart>
        <BodyChart body={body} lang={lang} unit={unit} />
      </section>
      <button type="button" className="line-button" onClick={onHeight} data-body-height>
        <span>{t.bodyHeight}</span>
        <b>{height ? `${displayLength(height, length)} ${length}` : t.bodyHeightNotSet}</b>
        <ChevronRight aria-hidden="true" />
      </button>
      {days.length > 0 && (
        <section>
          <h3>{t.bodyEntries(days.length)}</h3>
          <ul className="body-entries">
            {days.slice(0, shown).map((day) => {
              const { weight, waist, hips } = body!.entries[day];
              const measures = [
                waist && t.bodyWaistShort(`${displayLength(waist, length)} ${length}`),
                hips && t.bodyHipsShort(`${displayLength(hips, length)} ${length}`),
              ].filter(Boolean);
              return (
                <li key={day}>
                  <button type="button" className="line-button" onClick={() => onEntry(day)} data-body-entry={day}>
                    <span>
                      <span className="sr-only">{t.bodyEdit}: </span>
                      {formatLocalDay(day, lang)}
                      {measures.length > 0 && <small>{measures.join(', ')}</small>}
                    </span>
                    <b>{`${displayBodyWeight(weight, unit)} ${unit}`}</b>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          {days.length > shown && (
            <button type="button" className="side-button" onClick={() => setShown(shown + PAGE)} data-body-more>
              {t.bodyShowMore(Math.min(PAGE, days.length - shown))}
            </button>
          )}
        </section>
      )}
    </>
  );
};

// Body weight, waist and hips by day, and the height. Everything typed here is saved at once.
export const BodyScreen: React.FC<BodyScreenProps> = ({ body, unit, onSaveEntry, onDeleteEntry, onSetHeight, ...panel }) => {
  const { lang, isOpen, isCovered } = panel;
  const t = uiTranslations[lang];
  const [sheet, setSheet] = useOpenState<{ kind: 'entry'; day: string | null } | { kind: 'height' } | null>(isOpen, null);
  const close = () => setSheet(null);
  const over = { lang, isCovered, onClose: close };
  return (
    <>
      <Panel
        {...panel}
        kind="screen"
        isCovered={isCovered || sheet !== null}
        title={t.bodyTitle}
        subtitle={<p>{t.bodyPrivate}</p>}
        footer={
          <button type="button" className="main-button" onClick={() => setSheet({ kind: 'entry', day: null })} data-body-add>
            {t.bodyAddEntry}
          </button>
        }
      >
        <Content body={body} unit={unit} lang={lang} onEntry={(day) => setSheet({ kind: 'entry', day })} onHeight={() => setSheet({ kind: 'height' })} />
      </Panel>
      <EntrySheet {...over} isOpen={isOpen && sheet?.kind === 'entry'} day={sheet?.kind === 'entry' ? sheet.day : null} body={body} unit={unit} onSave={onSaveEntry} onDelete={onDeleteEntry} />
      <HeightSheet {...over} isOpen={isOpen && sheet?.kind === 'height'} height={body?.height} unit={unit} onSave={onSetHeight} />
    </>
  );
};
