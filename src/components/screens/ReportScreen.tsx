import React, { useLayoutEffect, useRef } from 'react';
import { Flag, TriangleAlert } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useOpenState } from '../../hooks/useOpenState';
import type { Cycle } from '../../lib/model';
import { reportFileName, reportImage } from '../../lib/reportImage';
import { buildReportView, ReportView } from '../../lib/reportView';
import { saveFile } from '../../lib/saveFile';
import type { WeightUnit } from '../../lib/units';
import type { EnrichedWorkoutDay } from '../../types/workout';
import { Panel, PanelProps } from '../panel/Panel';
import { Barbell } from './Barbell';
import { createReportStage, ReportStage } from './reportStage';

interface ReportScreenProps extends PanelProps {
  cycle: Cycle;
  weekNumber: number;
  days: EnrichedWorkoutDay[];
  unit: WeightUnit;
  isPast: boolean;
  savingDisabled: boolean;
  onNewWeek?: () => void;
  onMove?: (amount: number) => void;
}

const SAVED_MS = 3000;

const Poster: React.FC<{ view: ReportView; lang: Language }> = ({ view, lang }) => {
  const t = uiTranslations[lang];
  const { headline, totals, shares, days, isEmpty, isComplete } = view;
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<ReportStage>(null);
  // Loaded once, when the report opens
  useLayoutEffect(() => {
    const stage = createReportStage(rootRef.current!, shares);
    stageRef.current = stage;
    return () => stage.destroy();
  }, []);
  useLayoutEffect(() => stageRef.current!.show(headline.value, headline.text), [view]);

  return (
    <div ref={rootRef} className="report">
      <Barbell shares={shares} />
      {isEmpty && <p className="report-empty">{t.reportEmpty}</p>}
      <div className="report-totals" hidden={isEmpty}>
        <p className="report-headline" style={{ '--letters': headline.text(headline.value).length } as React.CSSProperties}>
          <span className="report-number" aria-hidden="true" />
          <span className="sr-only">{headline.text(headline.value)}</span>
          <small>{headline.label}</small>
        </p>
        <dl>
          {totals.map(({ label, done, total }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {done}
                <small>/{total}</small>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {!isEmpty && (
        <>
          {days.map((day) => (
            <section key={day.id} className="report-day" data-report-day={day.number}>
              <h3>
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="20" />
                  <circle className="is-share" cx="20" cy="20" r="16.5" pathLength="100" strokeDasharray={`${(100 * day.done) / day.total} 200`} transform="rotate(-90 20 20)" />
                </svg>
                <span aria-hidden="true">{day.number}</span>
                <span className="sr-only">{t.dayPill(day.number)}: </span>
                {day.title}
                <small>
                  {day.done}/{day.total}
                </small>
              </h3>
              <ul>
                {day.rows.map(({ id, name, top, isTicked, max }) => (
                  <li key={id} className={isTicked ? '' : 'is-open'}>
                    <span>
                      {name}
                      {max && (
                        <small>
                          <Flag aria-hidden="true" />
                          {max}
                        </small>
                      )}
                    </span>
                    <b>{top}</b>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {isComplete && <blockquote>{t.weeklyQuote}</blockquote>}
          <p className="report-sign">{t.verifiedBadge}</p>
        </>
      )}
    </div>
  );
};

// One week as a poster: the bar it loaded, the weight it moved, every exercise's best set. The current week and past
// weeks look the same, only the current one can be finished here.
export const ReportScreen: React.FC<ReportScreenProps> = ({ cycle, weekNumber, days, unit, isPast, savingDisabled, onNewWeek, ...panel }) => {
  const { lang } = panel;
  const t = uiTranslations[lang];
  const [image, setImage] = useOpenState<'idle' | 'working' | 'saved' | 'failed'>(panel.isOpen, 'idle');
  const view = buildReportView(cycle, weekNumber, days, lang, unit, t);

  const saveImage = async () => {
    if (image === 'working') return;
    setImage('working');
    try {
      saveFile(reportFileName(cycle, new Date()), await reportImage(view, t));
      setImage('saved');
      window.setTimeout(() => setImage((now) => (now === 'saved' ? 'idle' : now)), SAVED_MS);
    } catch (error) {
      console.error('The report image could not be made', error);
      setImage('failed');
    }
  };

  const footer = !view.isEmpty && (
    <>
      {image === 'failed' && (
        <p role="alert" className="notice is-problem">
          <TriangleAlert />
          {t.imageFailed}
        </p>
      )}
      <div className={isPast ? undefined : 'pair'}>
        <button type="button" className={isPast ? 'main-button is-small' : 'side-button'} onClick={saveImage} data-save-image={image}>
          {image === 'working' ? t.imageWorking : image === 'saved' ? t.imageSaved : t.saveImage}
        </button>
        {!isPast && (
          <button type="button" className="main-button is-small" onClick={onNewWeek} disabled={savingDisabled} aria-describedby={savingDisabled ? 'new-week-off' : undefined} data-new-week>
            {t.startNewWeekButton}
          </button>
        )}
      </div>
      {!isPast && savingDisabled && (
        <p id="new-week-off" className="foot-note">
          {t.startNewWeekSavingOff}
        </p>
      )}
    </>
  );
  return (
    <Panel {...panel} kind="screen" className="is-report" title={view.title} subtitle={<p>{view.dates}</p>} footer={footer}>
      <Poster view={view} lang={lang} />
    </Panel>
  );
};
