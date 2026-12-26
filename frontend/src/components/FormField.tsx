'use client';

import { useId, type InputHTMLAttributes } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: string;
}

/** Accessible labeled input with inline validation message. */
export function FormField({ label, error, hint, id, ...inputProps }: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[0.87rem] font-semibold text-slate-900" htmlFor={fieldId}>
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-inherit text-slate-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 focus:ring-[3px] ${
          error
            ? 'border-red-700 focus:border-red-700 focus:ring-red-700/10'
            : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-600/15'
        }`}
        {...inputProps}
      />
      {hint && !error && (
        <p className="text-xs text-slate-500" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-xs text-red-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
