import React, { ReactNode, Ref, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import type { DayView } from '../../lib/dayView';
import type { Mode } from '../../lib/mode';
import { DayPage } from './DayPage';
import { createHomeStage, HomeStage } from './homeStage';

interface HomeProps {
  ref: Ref<HomeStage>;
  days: DayView[];
  startDay: number;
  week: { number: number; done: number; total: number };
  lang: Language;
  mode: Mode;
  isCovered: boolean; // something lies over the whole page
  notice?: ReactNode;
  onOpenExercise: (slotId: string, row: HTMLElement) => void;
  onOpenReport: () => void;
  onOpenMenu: () => void;
  onToggleMode: (button: HTMLElement) => void;
}

export const Home: React.FC<HomeProps> = ({ ref, days, startDay, week, lang, mode, isCovered, notice, onOpenExercise, onOpenReport, onOpenMenu, onToggleMode }) => {
  const t = uiTranslations[lang];
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HomeStage>(null);
  const [day, setDay] = useState(startDay);

  useLayoutEffect(() => {
    // Read once: after that the pager itself knows where it is
    const stage = createHomeStage(rootRef.current!, { startDay, onDay: setDay });
    stageRef.current = stage;
    return () => {
      stage.destroy();
      stageRef.current = null;
    };
  }, []);
  useImperativeHandle(ref, () => stageRef.current!, []);

  useLayoutEffect(() => {
    days.forEach(({ done, total, rows }, index) => {
      stageRef.current?.setProgress(index, total > 0 ? done / total : 0);
      for (const row of rows) stageRef.current?.setDone(row.slotId, row.isDone);
    });
  }, [days]);

  return (
    <div ref={rootRef} className="home layer" inert={isCovered}>
      <div className="home-floor" />
      <div className="home-lamp" />
      <header className="home-top">
        <button type="button" className="week-chip" onClick={onOpenReport} aria-label={t.weekButtonLabel(week.number, week.done, week.total)}>
          <svg viewBox="0 0 28 28" fill="none" strokeWidth="5" aria-hidden="true">
            <circle cx="14" cy="14" r="10.5" stroke="currentColor" strokeOpacity=".22" />
            <circle
              cx="14"
              cy="14"
              r="10.5"
              stroke="currentColor"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray={`${week.total > 0 ? (week.done / week.total) * 100 : 0} 200`}
              strokeOpacity={week.done > 0 ? 1 : 0}
              transform="rotate(-90 14 14)"
            />
          </svg>
          <span>
            <b>{t.weekLabel(week.number)}</b>
            <small>{t.weekProgress(week.done, week.total)}</small>
          </span>
        </button>
        <button type="button" className="round" onClick={(event) => onToggleMode(event.currentTarget)} aria-label={mode === 'dark' ? t.toLight : t.toDark}>
          {mode === 'dark' ? <Sun /> : <Moon />}
        </button>
        <button type="button" className="round" onClick={onOpenMenu} aria-label={t.menuButton} aria-haspopup="dialog">
          <Menu />
        </button>
      </header>
      <main>
        {days.map((view, index) => (
          <DayPage key={view.id} day={view} lang={lang} isShown={index === day} notice={notice} onOpenExercise={onOpenExercise} />
        ))}
      </main>
      <div className="home-beam" />
      <nav className="rack">
        {days.map((view, index) => (
          <button
            key={view.id}
            type="button"
            onClick={() => stageRef.current?.goTo(index)}
            aria-label={t.dayButtonLabel(view.number, view.title, view.done, view.total)}
            aria-current={index === day ? 'page' : undefined}
          >
            <span className="rack-plate">
              <span className="rack-fill" />
              <span className="rack-lit" />
              <b>{view.number}</b>
            </span>
          </button>
        ))}
      </nav>
      <div className="home-blackout" />
    </div>
  );
};
