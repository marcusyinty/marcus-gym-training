import React from 'react';

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (value: T, button: HTMLElement) => void;
}

// A few choices side by side; the chalk mark slides to the chosen one
export const Segmented = <T extends string>({ label, value, options, onChange }: SegmentedProps<T>) => (
  <div
    className="segmented"
    role="group"
    aria-label={label}
    style={{ '--count': options.length, '--at': Math.max(0, options.findIndex((option) => option.value === value)) } as React.CSSProperties}
  >
    {options.map((option) => (
      <button key={option.value} type="button" aria-pressed={option.value === value} onClick={(event) => onChange(option.value, event.currentTarget)}>
        {option.text}
      </button>
    ))}
  </div>
);
