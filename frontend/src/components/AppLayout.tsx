'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/stores/authStore';
import { Brand } from '@/components/Brand';
import { getInitials } from '@/lib/validation';

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur md:px-6 md:py-3">
        <Brand />
        <div className="flex min-w-0 items-center gap-3">
          {user && (
            <span
              className="inline-flex min-w-0 items-center gap-2 text-[0.9rem] text-slate-500 max-[420px]:hidden"
              title={user.email}
            >
              <span
                className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700"
                aria-hidden="true"
              >
                {getInitials(user.name)}
              </span>
              <span className="max-w-56 truncate max-[760px]:max-w-28">{user.name}</span>
            </span>
          )}
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-transparent px-[0.85rem] py-[0.45rem] text-[0.87rem] font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-65"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[960px] px-4 pb-10 pt-5 max-[760px]:pb-10 md:px-6 md:pb-12 md:pt-8">
        {children}
      </main>
    </div>
  );
}
