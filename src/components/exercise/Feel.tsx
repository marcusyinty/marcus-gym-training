import React from 'react';
import type { UiTranslations } from '../../data/translations';
import type { SetTag } from '../../lib/store/reducer';

const TAGS: SetTag[] = ['easy', 'good', 'max'];

interface FeelProps {
  t: UiTranslations;
  tag: SetTag | undefined;
  onTag: (tag: SetTag | null) => void; // null: tapping the chosen one takes it away again
}

// How a done set felt: Easy, Good or Max, each with what it means
export const Feel: React.FC<FeelProps> = ({ t, tag, onTag }) => (
  <div className="feel" role="group">
    {TAGS.map((name) => (
      <button
        key={name}
        type="button"
        aria-pressed={tag === name}
        aria-label={`${t.tagNames[name]}: ${t.tagHelp[name]}`}
        data-tag={name}
        onClick={() => onTag(tag === name ? null : name)}
      >
        <b>{t.tagNames[name]}</b>
        <small>{t.tagShort[name]}</small>
      </button>
    ))}
  </div>
);
