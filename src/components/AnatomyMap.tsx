// The front and the back of a body with every muscle group as its own shape: the target muscles of an exercise
// stand out, a tap on any muscle tells its name.
import React, { useState } from 'react';
import { Language, uiTranslations } from '../data/translations';
import type { MuscleGroup } from '../types/workout';

interface Muscle {
  group: MuscleGroup;
  name: Record<Language, string>;
  path: string;
}

const muscle = (group: MuscleGroup, en: string, zh: string, path: string): Muscle => ({ group, name: { en, zh }, path });

const FRONT: Muscle[] = [
  muscle('upper-traps', 'Upper Traps', '斜方肌上束', 'M 38.5 31 Q 47.5 26 56.5 31 L 59 36 L 36 36 Z'),
  muscle('front-delts', 'Anterior Delts', '三角肌前束', 'M 33 36 C 27 37 26 46 31 51 C 34 48 35 41 33 36 Z M 62 36 C 68 37 69 46 64 51 C 61 48 60 41 62 36 Z'),
  muscle('side-delts', 'Lateral Delts', '三角肌中束', 'M 29 37 C 24 41 25 49 29 53 C 31 49 31 42 29 37 Z M 66 37 C 71 41 70 49 66 53 C 64 49 64 42 66 37 Z'),
  muscle('upper-chest', 'Clavicular Pectorals (Upper Chest)', '上胸 (锁骨头)', 'M 36 37 Q 47.5 37 47.5 44 L 36 44 Z M 59 37 Q 47.5 37 47.5 44 L 59 44 Z'),
  muscle('mid-lower-chest', 'Sternal Pectorals (Mid/Lower Chest)', '胸大肌中下部', 'M 36 45 L 47.5 45 L 47.5 55 Q 39 55 36 50 Z M 59 45 L 47.5 45 L 47.5 55 Q 56 55 59 50 Z'),
  muscle('biceps', 'Biceps Brachii', '肱二头肌', 'M 30 51 C 26 56 26 64 30 69 C 33 64 33 56 30 51 Z M 65 51 C 69 56 69 64 65 69 C 62 64 62 56 65 51 Z'),
  muscle('forearm-flexors', 'Forearm Flexors', '前臂屈肌群', 'M 28 71 C 25 78 26 88 28 94 C 30 88 30 78 28 71 Z M 67 71 C 70 78 69 88 67 94 C 65 88 65 78 67 71 Z'),
  muscle('forearm-extensors', 'Forearm Extensors', '前臂伸肌群', 'M 24 71 C 21 78 23 88 25 94 C 27 88 26 78 24 71 Z M 71 71 C 74 78 72 88 70 94 C 68 88 69 78 71 71 Z'),
  muscle('rectus-abdominis', 'Rectus Abdominis', '腹直肌', 'M 44 56 L 51 56 L 51 90 L 44 90 Z'),
  muscle('obliques', 'Obliques', '腹斜肌', 'M 36 55 L 43 56 L 43 88 L 38 83 Z M 59 55 L 52 56 L 52 88 L 57 83 Z'),
  muscle('quads', 'Quadriceps', '股四头肌', 'M 36 93 Q 32 123 38 148 L 46 148 Q 47 123 45 93 Z M 59 93 Q 63 123 57 148 L 49 148 Q 48 123 50 93 Z'),
  muscle('adductors', 'Adductors', '内收肌群', 'M 45 94 L 47 138 L 48 138 L 50 94 Z'),
  muscle('calves', 'Calves', '小腿', 'M 37 155 C 33 172 35 192 39 205 L 44 205 C 42 192 42 172 42 155 Z M 58 155 C 62 172 60 192 56 205 L 51 205 C 53 192 53 172 53 155 Z'),
];

const BACK: Muscle[] = [
  muscle('upper-traps', 'Upper Traps', '斜方肌上束', 'M 38.5 31 Q 47.5 26 56.5 31 L 52.5 45 L 42.5 45 Z'),
  muscle('rear-delts', 'Posterior Delts', '三角肌后束', 'M 32 37 C 26 38 25 47 30 52 C 33 49 34 42 32 37 Z M 63 37 C 69 38 70 47 65 52 C 62 49 61 42 63 37 Z'),
  muscle('triceps-long', 'Triceps (Long Head)', '肱三头肌 (长头)', 'M 31 52 C 28 59 28 65 31 70 C 33 65 33 59 31 52 Z M 64 52 C 67 59 67 65 64 70 C 62 65 62 59 64 52 Z'),
  muscle('triceps-lateral', 'Triceps (Lateral Head)', '肱三头肌 (外侧头)', 'M 28 52 C 25 59 26 65 28 70 C 30 65 30 59 28 52 Z M 67 52 C 70 59 69 65 67 70 C 65 65 65 59 67 52 Z'),
  muscle('rhomboids-mid-traps', 'Rhomboids & Mid Traps', '菱形肌 & 斜方肌中束', 'M 41 45 L 54 45 L 52 59 L 43 59 Z'),
  muscle('lats', 'Latissimus Dorsi', '背阔肌', 'M 35 53 C 31 62 36 79 42 84 L 43 60 Z M 60 53 C 64 62 59 79 53 84 L 52 60 Z'),
  muscle('lower-back', 'Erector Spinae (Lower Back)', '竖脊肌 (下背)', 'M 42 81 L 53 81 L 51 93 L 44 93 Z'),
  muscle('glutes', 'Gluteus Maximus', '臀大肌', 'M 32 93 C 32 112 44 117 46 93 Z M 63 93 C 63 112 51 117 49 93 Z'),
  muscle('hamstrings', 'Hamstrings', '腘绳肌', 'M 33 119 Q 29 142 35 149 L 43 149 Q 44 142 44 119 Z M 62 119 Q 66 142 60 149 L 52 149 Q 51 142 51 119 Z'),
  muscle('calves', 'Calves (Gastrocnemius)', '小腿腓肠肌', 'M 34 155 C 29 172 32 192 36 205 L 41 205 C 40 192 42 172 42 155 Z M 61 155 C 66 172 63 192 59 205 L 54 205 C 55 192 53 172 53 155 Z'),
];

interface AnatomyMapProps {
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  lang: Language;
  hasLegend?: boolean;
}

export const AnatomyMap: React.FC<AnatomyMapProps> = ({ primary, secondary, lang, hasLegend = false }) => {
  const t = uiTranslations[lang];
  const [tapped, setTapped] = useState<Muscle | null>(null);

  const body = (muscles: Muscle[], x: number, label: string) => (
    <g transform={`translate(${x},0)`}>
      <text x="47.5" y="9" textAnchor="middle">
        {label}
      </text>
      <circle cx="47.5" cy="22" r="9" />
      <path d="M44 30h7v4h-7z" />
      {muscles.map((one) => (
        <path
          key={one.group}
          d={one.path}
          className={`${primary.includes(one.group) ? 'is-primary' : secondary.includes(one.group) ? 'is-secondary' : ''} ${tapped?.name.en === one.name.en ? 'is-tapped' : ''}`}
          onClick={() => setTapped(tapped === one ? null : one)}
        >
          <title>{one.name[lang]}</title>
        </path>
      ))}
    </g>
  );

  return (
    <div className="anatomy">
      <svg viewBox="4 0 192 210" role="img" aria-label={t.targetAnatomy}>
        {body(FRONT, 0, t.frontView)}
        {body(BACK, 105, t.backView)}
      </svg>
      {hasLegend && (
        <div className="anatomy-legend">
          <span className="is-primary">{t.primaryTarget}</span>
          <span className="is-secondary">{t.secondaryTarget}</span>
          <output>{tapped ? tapped.name[lang] : t.tapMuscleNotice}</output>
        </div>
      )}
    </div>
  );
};
