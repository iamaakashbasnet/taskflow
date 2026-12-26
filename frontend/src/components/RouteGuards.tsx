'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/stores/authStore';
import { FullPageLoader } from '@/components/Feedback';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return <FullPageLoader label="Restoring your session..." />;
  }
  if (status !== 'authenticated') {
    return null;
  }
  return <>{children}</>;
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/');
    }
  }, [status, router]);

  if (status === 'loading') {
    return <FullPageLoader label="Checking your session..." />;
  }
  if (status === 'authenticated') {
    return null;
  }
  return <>{children}</>;
}
