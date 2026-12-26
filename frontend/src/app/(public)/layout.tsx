import type { ReactNode } from 'react';
import { PublicOnlyRoute } from '@/components/RouteGuards';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicOnlyRoute>{children}</PublicOnlyRoute>;
}
