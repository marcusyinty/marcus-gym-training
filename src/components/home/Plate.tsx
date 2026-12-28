import React from 'react';

interface PlateProps {
  id: string;
  day: string; // "DAY 1"
  sets: string; // "18 SETS"
}

// The bumper plate of one day. Its ring shows how much of the day is done (homeStage.ts draws it).
export const Plate: React.FC<PlateProps> = ({ id, day, sets }) => (
  <div className="plate" aria-hidden="true">
    <div className="plate-hub" />
    <svg viewBox="0 0 330 330">
      <path fill="var(--rub)" fillRule="evenodd" d="M165 2a163 163 0 1 0 .1 0zM165 86a79 79 0 1 1-.1 0z" />
      <g fill="none">
        <circle cx="165" cy="165" r="162" stroke="var(--edge)" strokeWidth="2" />
        <circle cx="165" cy="165" r="150" stroke="#fff" strokeOpacity=".13" strokeWidth="11" />
        <circle
          className="plate-ring"
          cx="165"
          cy="165"
          r="150"
          stroke="#f3f0ea"
          strokeWidth="11"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="0 200"
          transform="rotate(-90 165 165)"
        />
        <circle cx="165" cy="165" r="133" stroke="#fff" strokeOpacity=".1" strokeWidth="1.5" />
        <circle cx="165" cy="165" r="86" stroke="#fff" strokeOpacity=".16" strokeWidth="2" />
        <path id={id} d="M67 165a98 98 0 1 1 196 0a98 98 0 1 1-196 0" />
      </g>
      <text transform="rotate(-62 165 165)" textAnchor="middle" fontSize="34">
        <textPath href={`#${id}`} startOffset="20.6%">
          {day}
        </textPath>
        <textPath href={`#${id}`} startOffset="67.2%" fontSize="27">
          {sets}
        </textPath>
      </text>
      <g fill="#141315" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5">
        <circle cx="165" cy="112" r="7" />
        <circle cx="119.1" cy="191.5" r="7" />
        <circle cx="210.9" cy="191.5" r="7" />
      </g>
      <circle cx="165" cy="165" r="31" fill="#59575c" />
      <circle cx="165" cy="165" r="25" fill="#050506" />
    </svg>
    <div className="plate-shine" />
  </div>
);
