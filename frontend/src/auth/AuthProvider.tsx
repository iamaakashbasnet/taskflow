'use client';

import { useEffect, type ReactNode } from 'react';
import { setUnauthorizedHandler } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

/**
 * Connects the API layer's 401 handler to the auth store and restores any
 * saved session after hydration. Keeping this as a provider means the store
 * itself stays free of browser-only side effects at import time.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    setUnauthorizedHandler((code) => {
      useAuthStore.getState().handleUnauthorized(code);
    });
    void useAuthStore.getState().restoreSession();

    return () => setUnauthorizedHandler(null);
  }, []);

  return <>{children}</>;
}
