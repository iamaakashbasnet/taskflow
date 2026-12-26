import type { ReactNode } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { ProtectedRoute } from '@/components/RouteGuards';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}
