import React from 'react';
import { Delete } from 'lucide-react';
import type { UiTranslations } from '../../data/translations';

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'delete' | 'done';

const DIGITS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface KeypadProps {
  t: UiTranslations;
  isOpen: boolean;
  hasPoint: boolean;
  onKey: (key: Key) => void;
}

// Our own keys: the phone's keyboard would push the whole screen around
export const Keypad: React.FC<KeypadProps> = ({ t, isOpen, hasPoint, onKey }) => (
  <div className="keypad" inert={!isOpen}>
    {DIGITS.map((digit) => (
      <button key={digit} type="button" onClick={() => onKey(digit)}>
        {digit}
      </button>
    ))}
    <button type="button" className="is-zero" onClick={() => onKey('0')}>
      0
    </button>
    <button type="button" onClick={() => onKey('.')} disabled={!hasPoint} aria-label={t.keyPoint}>
      .
    </button>
    <button type="button" className="is-delete" onClick={() => onKey('delete')} aria-label={t.keyDelete}>
      <Delete />
    </button>
    <button type="button" className="is-done" onClick={() => onKey('done')}>
      {t.keyDone}
    </button>
  </div>
);
