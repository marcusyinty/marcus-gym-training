import React from 'react';
import { uiTranslations } from '../../data/translations';
import { updateLogs } from '../../data/updates';
import { APP_VERSION, formatLogDate } from '../../lib/appInfo';
import { Panel, PanelProps } from '../panel/Panel';

interface AboutScreenProps extends PanelProps {
  onMove: (amount: number) => void;
}

export const AboutScreen: React.FC<AboutScreenProps> = (panel) => {
  const { lang } = panel;
  const t = uiTranslations[lang];
  return (
    <Panel {...panel} kind="screen" title={t.aboutTitle}>
      <p className="about-words">{t.aboutContent}</p>
      <section>
        <h3>
          {t.devLogTitle}
          <small data-app-version>v{APP_VERSION}</small>
        </h3>
        <ol className="log">
          {updateLogs.map((log) => (
            <li key={log.id}>
              <h4>
                {log.version && <b data-log-version>{log.version}</b>}
                {log.title && <span>{log.title[lang]}</span>}
                <time dateTime={log.isoDate}>{formatLogDate(log, lang)}</time>
              </h4>
              {log.content && <p>{log.content[lang]}</p>}
              {log.bullets && (
                <ul data-log-bullets>
                  {log.bullets[lang].map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>
      <p className="about-foot">
        <b>{t.footerTitle}</b>
        <br />
        {t.footerSub}
      </p>
    </Panel>
  );
};
