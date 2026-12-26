import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const styles = {
    primary: 'border-transparent bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50',
    danger: 'border-transparent bg-red-600 text-white hover:bg-red-700',
  }[variant];

  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg border px-[0.95rem] py-[0.55rem] text-[0.9rem] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-65 ${styles} ${className}`}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 min-[761px]:flex-row min-[761px]:items-start min-[761px]:justify-between">
      <div>
        <h1 className="text-[1.65rem] font-bold leading-tight tracking-[-0.02em] max-[420px]:text-[1.45rem]">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 text-[0.95rem] text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ${className}`}>
      {children}
    </section>
  );
}

export function SelectField({
  label,
  error,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string | null }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[0.87rem] font-semibold text-slate-900" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-600 focus:ring-[3px] focus:ring-indigo-600/15"
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}

export function TextAreaField({
  label,
  error,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string | null }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[0.87rem] font-semibold text-slate-900" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className="min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-600 focus:ring-[3px] focus:ring-indigo-600/15"
        {...props}
      />
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const tones: Record<string, string> = {
    TODO: 'bg-slate-100 text-slate-700',
    IN_PROGRESS: 'bg-blue-50 text-blue-700',
    COMPLETED: 'bg-green-50 text-green-700',
    LOW: 'bg-slate-100 text-slate-700',
    MEDIUM: 'bg-amber-50 text-amber-800',
    HIGH: 'bg-red-50 text-red-700',
  };
  const labels: Record<string, string> = {
    TODO: 'To do',
    IN_PROGRESS: 'In progress',
    COMPLETED: 'Done',
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tones[value] ?? 'bg-slate-100 text-slate-700'}`}>
      {labels[value] ?? value.replace('_', ' ')}
    </span>
  );
}

export function PriorityMark({ value }: { value: string }) {
  const tones: Record<string, string> = {
    LOW: 'bg-slate-400',
    MEDIUM: 'bg-amber-500',
    HIGH: 'bg-red-500',
  };
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${tones[value] ?? 'bg-slate-400'}`}
      title={value === 'HIGH' ? 'High priority' : value === 'MEDIUM' ? 'Medium priority' : 'Low priority'}
      aria-hidden="true"
    />
  );
}
