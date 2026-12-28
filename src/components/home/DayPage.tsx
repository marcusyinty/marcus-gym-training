import React, { memo, ReactNode } from 'react';
import { ArrowLeftRight, Dumbbell } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import type { DayView } from '../../lib/dayView';
import { coverPosition } from '../../lib/cover';
import { Plate } from './Plate';

interface DayPageProps {
  day: DayView;
  lang: Language;
  isShown: boolean; // the other pages can't be reached by keyboard or screen reader
  notice?: ReactNode;
  onOpenExercise: (slotId: string, row: HTMLElement) => void;
}

const Tick = () => (
  <svg viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 18l8 8L28 9" />
  </svg>
);

export const DayPage = memo<DayPageProps>(({ day, lang, isShown, notice, onOpenExercise }) => {
  const t = uiTranslations[lang];
  return (
    <section className="day" aria-label={t.dayPill(day.number)} inert={!isShown}>
      <div className="day-hero">
        <Plate id={`plate-${day.id}`} day={t.plateDay(day.number)} sets={t.plateSets(day.total)} />
        <div className="day-title">
          <h2>{day.title}</h2>
          <p>{day.muscles}</p>
        </div>
        <div className="plate plate-title" aria-hidden="true">
          <div className="day-title">
            <div className="h2">{day.title}</div>
            <p>{day.muscles}</p>
          </div>
        </div>
      </div>
      <div className="day-list" data-day={day.id}>
        {notice}
        {day.rows.map((row) => (
          <button key={row.slotId} type="button" className="row" data-slot={row.slotId} onClick={(event) => onOpenExercise(row.slotId, event.currentTarget)}>
            <span className="row-picture">
              {row.picture ? (
                <img
                  src={row.picture.small}
                  alt=""
                  width={66}
                  height={80}
                  draggable={false}
                  style={{ objectPosition: coverPosition(row.picture.focus, 66 / 80), scale: String(row.picture.zoom) }}
                />
              ) : (
                <Dumbbell aria-hidden="true" />
              )}
              <span className="row-tick">
                <Tick />
              </span>
            </span>
            <span>
              <b>{row.name}</b>
              <small>
                {row.isSwapped && <ArrowLeftRight role="img" aria-label={t.swappedButton} />}
                {row.line}
              </small>
            </span>
          </button>
        ))}
        <div className="day-about">
          <p>{day.description}</p>
          <p>{t.beginnerStandardText}</p>
        </div>
      </div>
    </section>
  );
});
