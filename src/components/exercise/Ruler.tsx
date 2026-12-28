import React, { memo } from 'react';
import { weightStep } from '../../lib/suggest';
import type { WeightUnit } from '../../lib/units';
import { RULER_GAP, RULER_MAX } from './dial';

const LONG_EVERY = 4; // a long line and a number every 10 kg / 20 lbs
const START = 10;

// The marks of the weight ruler (dial.ts slides them)
export const RulerStrip = memo<{ unit: WeightUnit }>(({ unit }) => {
  const steps = RULER_MAX[unit] / weightStep(unit);
  const marks = Array.from({ length: steps + 1 }, (_, i) => i);
  return (
    <svg width={steps * RULER_GAP + 2 * START} height="66" aria-hidden="true">
      <path
        d={marks.map((i) => `M${i * RULER_GAP + START} 4v${i % LONG_EVERY ? 16 : 28}`).join('')}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g fill="currentColor" fontSize="14" fontWeight="650" textAnchor="middle">
        {marks
          .filter((i) => i % LONG_EVERY === 0)
          .map((i) => (
            <text key={i} x={i * RULER_GAP + START} y="60">
              {i * weightStep(unit)}
            </text>
          ))}
      </g>
    </svg>
  );
});
