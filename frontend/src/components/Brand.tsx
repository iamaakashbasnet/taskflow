import Link from 'next/link';

export function Brand({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 text-[1.1rem] font-bold tracking-[-0.01em] text-slate-900 hover:no-underline ${className}`}
    >
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-indigo-600 text-[0.78rem] font-bold tracking-[0.03em] text-white"
        aria-hidden="true"
      >
        TF
      </span>
      TaskFlow
    </Link>
  );
}
