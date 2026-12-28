import React, { ChangeEvent, useRef } from 'react';
import { CircleCheck, Download, TriangleAlert, Upload } from 'lucide-react';
import { Language, uiTranslations } from '../../data/translations';
import { useOpenState } from '../../hooks/useOpenState';
import type { AppDataV3 } from '../../lib/model';
import { saveFile } from '../../lib/saveFile';
import type { RestoreResult } from '../../lib/store/appDataStore';
import { createBackupFile, MAX_BACKUP_BYTES, ParsedBackup, parseBackupFile, summarizeData } from '../../lib/store/backup';
import { Panel, PanelProps } from '../panel/Panel';

type ReadyBackup = Extract<ParsedBackup, { ok: true }>;
type Message = { isProblem: boolean; text: string };

interface DataScreenProps extends PanelProps {
  data: AppDataV3;
  savingDisabled: boolean;
  onRestore: (data: AppDataV3) => RestoreResult;
  onMove: (amount: number) => void;
}

// Reads a picked file as text (File.text() is missing on older phones)
const readFileText = (file: File): Promise<string> =>
  typeof file.text === 'function'
    ? file.text()
    : new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
      });

const formatDate = (iso: string, lang: Language) => new Date(iso).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// All workout and body data into a backup file, or everything replaced by one. Nothing changes until the person has
// seen what is in the file and what is on this phone. Settings are not part of a backup.
export const DataScreen: React.FC<DataScreenProps> = ({ data, savingDisabled, onRestore, ...panel }) => {
  const { lang, isOpen, isCovered } = panel;
  const t = uiTranslations[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useOpenState<Message | null>(isOpen, null);
  const [picked, setPicked] = useOpenState<ReadyBackup | null>(isOpen, null);

  const backUp = () => {
    try {
      const { fileName, text } = createBackupFile(data, new Date());
      saveFile(fileName, new Blob([text], { type: 'application/json' }));
      setMessage({ isProblem: false, text: t.backupSaved(fileName) });
    } catch (error) {
      setMessage({ isProblem: true, text: t.backupFailed });
    }
  };
  const pickFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // so picking the same file again still works
    if (!file) return;
    const refuse = (text: string) => setMessage({ isProblem: true, text });
    if (file.size > MAX_BACKUP_BYTES) return refuse(t.restoreErrors.tooLarge);
    let text: string;
    try {
      text = await readFileText(file);
    } catch (error) {
      return refuse(t.restoreErrors.readFailed);
    }
    const parsed = parseBackupFile(text);
    if (!parsed.ok) return refuse(t.restoreErrors[parsed.error]);
    setMessage(null);
    setPicked(parsed);
  };
  const restore = (backup: ReadyBackup) => {
    const result = onRestore(backup.data);
    setPicked(null);
    setMessage(result.ok ? { isProblem: false, text: t.restoreDone } : { isProblem: true, text: t.restoreErrors[result.error] });
  };

  const current = summarizeData(data);
  const onPhone = <b>{savingDisabled ? t.restoreOnPhoneUnreadable : t.restoreCounts(current.weeks, current.tickedSets)}</b>;
  return (
    <>
      <Panel {...panel} kind="screen" isCovered={isCovered || picked !== null} title={t.dataSectionTitle}>
        <p className="sheet-text">{t.dataSectionText}</p>
        <dl className="compare">
          <div>
            <dt>{t.restoreOnPhone}</dt>
            <dd>{onPhone}</dd>
          </div>
        </dl>
        <div className="sheet-buttons">
          <button type="button" className="main-button" onClick={backUp} disabled={savingDisabled} aria-describedby={savingDisabled ? 'backup-off' : undefined} data-backup>
            <Download aria-hidden="true" />
            {t.backupButton}
          </button>
          {savingDisabled && (
            <p id="backup-off" className="foot-note">
              {t.backupUnavailable}
            </p>
          )}
          <button type="button" className="side-button" onClick={() => fileRef.current!.click()} data-restore>
            <Upload aria-hidden="true" />
            {t.restoreButton}
          </button>
          <div aria-live="polite">
            {message && (
              <p className={`notice ${message.isProblem ? 'is-problem' : ''}`} data-message>
                {message.isProblem ? <TriangleAlert /> : <CircleCheck />}
                {message.text}
              </p>
            )}
          </div>
        </div>
        {/* Opened by the button; it stays in the page (only out of sight), or some phones refuse to open it */}
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={pickFile} tabIndex={-1} aria-hidden="true" className="sr-only" />
      </Panel>
      <Panel lang={lang} isCovered={isCovered} isOpen={isOpen && picked !== null} onClose={() => setPicked(null)} kind="sheet" title={t.restoreConfirmTitle}>
        {picked && (
          <>
            <dl className="compare">
              <div>
                <dt>{t.restoreFromFile}</dt>
                <dd>
                  <b>{t.restoreCounts(picked.summary.weeks, picked.summary.tickedSets)}</b>
                  {picked.exportedAt ? t.restoreBackupDate(formatDate(picked.exportedAt, lang)) : t.restoreUnknownDate}
                </dd>
              </div>
              <div>
                <dt>{t.restoreOnPhone}</dt>
                <dd>{onPhone}</dd>
              </div>
            </dl>
            {/* A backup made before notes or body measurements existed keeps this phone's */}
            <ul className="restore-notes">
              {picked.droppedAny && <li>{t.restoreDropped}</li>}
              <li>{picked.keepsCurrentRemarks ? t.restoreRemarksKept : t.restoreRemarksReplaced}</li>
              <li>{picked.keepsCurrentBody ? t.restoreBodyKept : t.restoreBodyReplaced}</li>
              <li>{t.restoreWarning}</li>
            </ul>
            <div className="pair">
              <button type="button" className="side-button" onClick={() => setPicked(null)}>
                {t.cancel}
              </button>
              <button type="button" className="main-button is-small" onClick={() => restore(picked)} data-restore-confirm>
                {t.restoreConfirmButton}
              </button>
            </div>
          </>
        )}
      </Panel>
    </>
  );
};
