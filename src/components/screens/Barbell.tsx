import React from 'react';
import { BAR, barPath, barPlates } from '../../lib/barbell';

interface BarbellProps {
  shares: number[]; // of every day, 0 to 1
}

const { width, height, middle, collar, plate, plateHeight } = BAR;
const top = middle - plateHeight / 2;

export const Barbell: React.FC<BarbellProps> = ({ shares }) => (
  <svg className="barbell" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <path className="barbell-bar" d={barPath(0)} />
    {[-1, 1].map((side) => (
      <rect key={side} className="barbell-collar" x={width / 2 + side * (collar - 3) - 4} y={middle - 13} width={8} height={26} rx={3} />
    ))}
    {barPlates(shares.length).map(({ day, side, x }) => {
      const share = Math.min(1, shares[day]);
      return (
        <g key={`${day}${side}`} className="barbell-plate">
          <rect className="is-empty" x={x + 0.75} y={top + 0.75} width={plate - 1.5} height={plateHeight - 1.5} rx={3.5} />
          {share > 0 && <rect className="is-full" x={x} y={top + (1 - share) * plateHeight} width={plate} height={share * plateHeight} rx={4} />}
        </g>
      );
    })}
  </svg>
);
