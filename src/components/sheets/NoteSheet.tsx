import React, { useLayoutEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { uiTranslations } from '../../data/translations';
import { limitRemarkInput, REMARK_MAX_LENGTH, REMARK_MAX_LINES, remarkLength } from '../../lib/remarks';
import type { RemarkResult } from '../../lib/store/appDataStore';
import { Panel, PanelProps } from '../panel/Panel';

interface NoteSheetProps extends PanelProps {
  exerciseName: string; // the exercise really done: its note is shown and saved
  text: string;
  onSave: (text: string) => RemarkResult;
}

// Typing or pasting can't go past 3 lines or 200 characters. Saving empty text deletes the note.
const Editor: React.FC<NoteSheetProps> = ({ text: saved, onSave, lang, onClose }) => {
  const t = uiTranslations[lang];
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  // In the same tap that opened it, or phones keep the keyboard closed
  useLayoutEffect(() => {
    const box = boxRef.current!;
    box.focus({ preventScroll: true });
    box.setSelectionRange(box.value.length, box.value.length);
  }, []);
  const length = remarkLength(text);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const result = onSave(text);
        if (result.ok) onClose();
        else setError(result.reason === 'savingOff' ? t.swapSavingOff : t.changeSaveFailed);
      }}
    >
      <textarea
        ref={boxRef}
        className="field"
        value={text}
        rows={REMARK_MAX_LINES}
        onChange={(event) => setText(limitRemarkInput(event.target.value))}
        onKeyDown={(event) => {
          // A fourth line is not allowed: Enter does nothing once there are three
          if (event.key === 'Enter' && text.split('\n').length >= REMARK_MAX_LINES) event.preventDefault();
        }}
        placeholder={t.remarkPlaceholder}
        aria-label={t.detailsNote}
        aria-describedby="note-hint"
        data-remark-input
      />
      <div className="note-under">
        <p id="note-hint">{t.remarkHint}</p>
        <span aria-live="polite" className={length >= REMARK_MAX_LENGTH - 10 ? 'is-nearly-full' : ''} data-remark-counter>
          {length}/{REMARK_MAX_LENGTH}
        </span>
      </div>
      {error && (
        <p role="alert" className="notice is-problem">
          <TriangleAlert />
          {error}
        </p>
      )}
      <div className="pair">
        <button type="button" className="side-button" onClick={onClose}>
          {t.cancel}
        </button>
        <button type="submit" className="main-button is-small" data-remark-save>
          {t.remarkSave}
        </button>
      </div>
    </form>
  );
};

export const NoteSheet: React.FC<NoteSheetProps> = (props) => {
  const { exerciseName, text, onSave, ...panel } = props;
  return (
    <Panel {...panel} kind="sheet" title={uiTranslations[panel.lang].remarkTitle(exerciseName)}>
      <Editor {...props} />
    </Panel>
  );
};
