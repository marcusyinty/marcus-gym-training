import React, { InputHTMLAttributes, Ref, useId } from 'react';

interface UnitFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
  label: string;
  hint?: string; // after the label, e.g. "optional"
  unit?: string; // after the number
  problem?: string | null;
}

// A labelled text field; what is wrong with it is said right under it
export const UnitField: React.FC<UnitFieldProps> = ({ ref, label, hint, unit, problem, ...input }) => {
  const id = useId();
  return (
    <div className="unit-field">
      <label htmlFor={id}>
        {label}
        {hint && <small>{hint}</small>}
      </label>
      <div>
        <input {...input} ref={ref} id={id} className="field" autoComplete="off" aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-problem` : undefined} />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
      {problem && (
        <p id={`${id}-problem`} data-problem>
          {problem}
        </p>
      )}
    </div>
  );
};
