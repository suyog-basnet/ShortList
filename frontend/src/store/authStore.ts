import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthSession, AuthUser } from '../types';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  /** Replace the whole session (after login/register). */
  setSession: (session: AuthSession) => void;
  /** Swap in rotated tokens after a silent refresh. */
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: AuthUser) => void;
  /** Clears local state only; use `performLogout()` from api/auth to also revoke server-side. */
  clear: () => void;
}

/**
 * Tokens are persisted to localStorage so sessions survive reloads. Trade-off: any XSS could read
 * them. The refresh token is rotated on every use and revoked on logout / password change.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      setSession: (s) =>
        set({ user: s.user, accessToken: s.accessToken, refreshToken: s.refreshToken, isAuthenticated: true }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),
      clear: () => set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false }),
    }),
    { name: 'shortlist-auth' },
  ),
);
