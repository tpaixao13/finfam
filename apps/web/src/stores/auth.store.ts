import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isOwner: boolean;
}

interface AuthTenant {
  id: string;
  name: string;
  plan: string;
  trialExpiresAt: string | null;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  tenant: AuthTenant | null;
  setAuth: (token: string, user: AuthUser, tenant: AuthTenant) => void;
  setAccessToken: (token: string) => void;
  clear: () => void;
  isAuthenticated: () => boolean;
  isTrialExpired: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      user: null,
      tenant: null,

      setAuth: (accessToken, user, tenant) =>
        set({ accessToken, user, tenant }),

      setAccessToken: (accessToken) =>
        set({ accessToken }),

      clear: () =>
        set({ accessToken: null, user: null, tenant: null }),

      isAuthenticated: () => !!get().accessToken && !!get().user,

      isTrialExpired: () => {
        const tenant = get().tenant;
        if (!tenant || tenant.plan !== 'trial') return false;
        if (!tenant.trialExpiresAt) return false;
        return new Date(tenant.trialExpiresAt) < new Date();
      },
    }),
    {
      name: 'finfam-auth',
      // Salva apenas user e tenant — access token é efêmero (in-memory)
      partialize: (state) => ({ user: state.user, tenant: state.tenant }),
    },
  ),
);
