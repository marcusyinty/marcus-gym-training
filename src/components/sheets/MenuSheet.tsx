import React from 'react';
import { CalendarDays, ChevronRight, Database, Eraser, History, Info, Ruler } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { APP_VERSION } from '../../lib/appInfo';
import type { Mode } from '../../lib/mode';
import type { RestSound } from '../../lib/savedData';
import type { WeightUnit } from '../../lib/units';
import { Panel, PanelProps } from '../panel/Panel';
import { Segmented } from '../panel/Segmented';

export type MenuTarget = 'report' | 'weeks' | 'body' | 'data' | 'about' | 'reset';

interface MenuSheetProps extends PanelProps {
  week: { number: number; done: number; total: number };
  pastWeeks: number;
  unit: WeightUnit;
  sound: RestSound;
  mode: Mode;
  onGo: (target: MenuTarget) => void;
  onLanguage: (lang: Language) => void;
  onUnit: (unit: WeightUnit) => void;
  onSound: (sound: RestSound) => void;
  onMode: (mode: Mode, from: HTMLElement) => void;
}

export const MenuSheet: React.FC<MenuSheetProps> = ({ week, pastWeeks, unit, sound, mode, onGo, onLanguage, onUnit, onSound, onMode, ...panel }) => {
  const { lang } = panel;
  const t = uiTranslations[lang];
  const places: { target: MenuTarget; icon: React.ReactNode; name: string; value: string }[] = [
    { target: 'report', icon: <CalendarDays />, name: t.weeklyReportBtn, value: `${week.done} / ${week.total}` },
    { target: 'weeks', icon: <History />, name: t.historyTitle, value: pastWeeks > 0 ? String(pastWeeks) : '' },
    { target: 'body', icon: <Ruler />, name: t.bodyTitle, value: '' }, // private: its numbers show only on its own screen
    { target: 'data', icon: <Database />, name: t.dataSectionTitle, value: '' },
    { target: 'about', icon: <Info />, name: t.menuAbout, value: APP_VERSION },
  ];
  return (
    <Panel {...panel} kind="sheet" title={t.menuTitle}>
      <ul className="menu-places">
        {places.map(({ target, icon, name, value }) => (
          <li key={target} className="rise">
            <button type="button" onClick={() => onGo(target)} data-go={target}>
              {icon}
              <b>{name}</b>
              <span>{value}</span>
              <ChevronRight />
            </button>
          </li>
        ))}
      </ul>
      <div className="menu-settings rise">
        <span>{t.menuLanguage}</span>
        <Segmented
          label={t.menuLanguage}
          value={lang}
          options={[
            { value: 'en', text: 'English' },
            { value: 'zh', text: '中文' },
          ]}
          onChange={onLanguage}
        />
        <span>{t.menuUnit}</span>
        <Segmented
          label={t.menuUnit}
          value={unit}
          options={[
            { value: 'kg', text: 'kg' },
            { value: 'lbs', text: 'lbs' },
          ]}
          onChange={onUnit}
        />
        <span>{t.menuSound}</span>
        <Segmented
          label={t.menuSound}
          value={sound}
          options={[
            { value: 'on', text: t.switchOn },
            { value: 'off', text: t.switchOff },
          ]}
          onChange={onSound}
        />
        <span>{t.menuLook}</span>
        <Segmented
          label={t.menuLook}
          value={mode}
          options={[
            { value: 'dark', text: t.lookDark },
            { value: 'light', text: t.lookLight },
          ]}
          onChange={onMode}
        />
      </div>
      <button type="button" className="side-button rise" onClick={() => onGo('reset')} data-go="reset">
        <Eraser />
        {t.menuReset}
      </button>
    </Panel>
  );
};
