'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/stores/authStore';
import { Brand } from '@/components/Brand';
import { listNotifications, markNotificationRead } from '@/lib/taskflowApi';
import { getInitials } from '@/lib/validation';
import type { NotificationItem } from '@/types';

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const isBoard = /^\/projects\/[^/]+$/.test(pathname);

  useEffect(() => {
    if (!token) return;
    listNotifications(token)
      .then(setNotifications)
      .catch(() => undefined);
  }, [token]);

  const unreadCount = notifications.filter((item) => !item.readAt).length;

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur md:px-6 md:py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Brand />
            <nav className="hidden items-center gap-3 text-sm font-medium text-slate-600 min-[761px]:flex">
              <Link href="/">Dashboard</Link>
              <Link href="/projects">Projects</Link>
              <Link href="/profile">Profile</Link>
            </nav>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative">
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold"
                onClick={() => setOpen((value) => !value)}
              >
                Alerts{unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-slate-500">No notifications yet.</p>
                  ) : (
                    <ul className="grid max-h-80 gap-2 overflow-auto">
                      {notifications.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-slate-50"
                            onClick={async () => {
                              if (!token) return;
                              if (!item.readAt) {
                                const updated = await markNotificationRead(token, item.id);
                                setNotifications((current) =>
                                  current.map((entry) => (entry.id === updated.id ? updated : entry)),
                                );
                              }
                              setOpen(false);
                              if (item.taskId) router.push(`/tasks/${item.taskId}`);
                            }}
                          >
                            <p className="text-sm font-semibold">{item.title}</p>
                            <p className="text-xs text-slate-500">{item.message}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            {user && (
              <Link
                href="/profile"
                className="inline-flex min-w-0 items-center gap-2 text-[0.9rem] text-slate-500 max-[420px]:hidden"
                title={user.email}
              >
                <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-56 truncate max-[760px]:max-w-28">{user.name}</span>
              </Link>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-[0.85rem] py-[0.45rem] text-[0.87rem] font-semibold"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
        </div>
        <nav className="mt-2 flex gap-3 text-sm font-medium text-slate-600 min-[761px]:hidden">
          <Link href="/">Dashboard</Link>
          <Link href="/projects">Projects</Link>
          <Link href="/profile">Profile</Link>
        </nav>
      </header>
      <main
        className={
          isBoard
            ? 'flex w-full flex-1 flex-col px-4 pb-4 pt-4 md:px-6'
            : 'mx-auto w-full max-w-[1080px] px-4 pb-10 pt-5 md:px-6 md:pb-12 md:pt-8'
        }
      >
        {children}
      </main>
    </div>
  );
}
