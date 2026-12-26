import type { ReactNode } from 'react';

export function FullPageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-3 text-[0.95rem] text-slate-500"
      role="status"
      aria-live="polite"
    >
      <span
        className="h-6 w-6 animate-spin rounded-full border-[3px] border-indigo-100 border-t-indigo-600"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

const alertToneClasses = {
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-green-200 bg-green-50 text-green-700',
  info: 'border-blue-200 bg-blue-50 text-blue-700',
} as const;

export function Alert({
  tone = 'error',
  children,
}: {
  tone?: keyof typeof alertToneClasses;
  children: ReactNode;
}) {
  return (
    <div
      className={`mb-4 rounded-lg border px-3.5 py-2.5 text-[0.9rem] ${alertToneClasses[tone]}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}
