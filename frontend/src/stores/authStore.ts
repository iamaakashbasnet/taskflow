import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { ApiError, apiRequest } from '@/lib/api';
import type { AuthPayload, User } from '@/types';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface ProfileUpdateInput {
  name?: string;
  email?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  status: AuthStatus;
  sessionMessage: string | null;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): void;
  updateProfile(input: ProfileUpdateInput): Promise<User>;
  restoreSession(): Promise<void>;
  handleUnauthorized(code: string): void;
  clearSessionMessage(): void;
}

const TOKEN_STORAGE_KEY = 'taskflow.accessToken';

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Storage can be unavailable (private mode); the in-memory session still works.
  }
}

function removeStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures while clearing.
  }
}

let restorePromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  token: null,
  status: 'loading',
  sessionMessage: null,

  login: async (email, password) => {
    const payload = await apiRequest<AuthPayload>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    writeStoredToken(payload.accessToken);
    set({
      token: payload.accessToken,
      user: payload.user,
      status: 'authenticated',
      sessionMessage: null,
    });
  },

  register: async (name, email, password) => {
    const payload = await apiRequest<AuthPayload>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    writeStoredToken(payload.accessToken);
    set({
      token: payload.accessToken,
      user: payload.user,
      status: 'authenticated',
      sessionMessage: null,
    });
  },

  logout: () => {
    removeStoredToken();
    restorePromise = null;
    set({ token: null, user: null, status: 'anonymous', sessionMessage: null });
  },

  updateProfile: async (input) => {
    const token = get().token;
    if (!token) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required');
    }
    const updated = await apiRequest<User>('/users/me', {
      method: 'PATCH',
      body: input,
      token,
    });
    set({ user: updated });
    return updated;
  },

  restoreSession: () => {
    if (restorePromise) {
      return restorePromise;
    }

    restorePromise = (async () => {
      const storedToken = readStoredToken();
      if (!storedToken) {
        set({ status: 'anonymous' });
        return;
      }

      try {
        const profile = await apiRequest<User>('/users/me', { token: storedToken });
        set({
          user: profile,
          token: storedToken,
          status: 'authenticated',
          sessionMessage: null,
        });
      } catch (error) {
        removeStoredToken();
        const unauthorized = error instanceof ApiError && error.status === 401;
        set((state) => ({
          token: null,
          user: null,
          status: 'anonymous',
          sessionMessage: unauthorized
            ? state.sessionMessage
            : error instanceof ApiError
              ? error.message
              : 'Could not restore your session. Please sign in again.',
        }));
      }
    })();

    return restorePromise;
  },

  handleUnauthorized: (code) => {
    if (code === 'INVALID_CREDENTIALS') {
      return;
    }
    removeStoredToken();
    set({
      token: null,
      user: null,
      status: 'anonymous',
      sessionMessage:
        code === 'TOKEN_EXPIRED'
          ? 'Your session has expired. Please sign in again.'
          : 'Your session is no longer valid. Please sign in again.',
    });
  },

  clearSessionMessage: () => set({ sessionMessage: null }),
}));

export function useAuth() {
  return useAuthStore(
    useShallow((state) => ({
      user: state.user,
      status: state.status,
      sessionMessage: state.sessionMessage,
      token: state.token,
      login: state.login,
      register: state.register,
      logout: state.logout,
      updateProfile: state.updateProfile,
      clearSessionMessage: state.clearSessionMessage,
    })),
  );
}
