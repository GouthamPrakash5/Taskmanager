import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser, Organization } from '@/shared/types/api.types';

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  organization: Organization | null;
  setAuth: (payload: { accessToken: string; user: AuthUser; organization: Organization }) => void;
  clearAuth: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      user: null,
      organization: null,
      setAuth: ({ accessToken, user, organization }) => set({ accessToken, user, organization }),
      clearAuth: () => set({ accessToken: null, user: null, organization: null }),
      hasPermission: (permission) => {
        const perms = get().user?.permissions ?? [];
        return perms.includes(permission);
      },
    }),
    {
      name: 'tm-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        user: state.user,
        organization: state.organization,
      }),
    },
  ),
);
