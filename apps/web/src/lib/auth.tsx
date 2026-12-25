'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createApiClient, type ApiClient, type AuthResult, type MeEntitlement } from '@ydsplus/shared';

const TOKEN_KEY = 'ydsplus:token';
const USER_KEY = 'ydsplus:user';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

interface AuthState {
  api: ApiClient;
  ready: boolean;
  user: AuthResult['user'] | null;
  entitlement: MeEntitlement | null;
  signIn: (result: AuthResult) => void;
  signOut: () => void;
  refreshEntitlement: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthResult['user'] | null>(null);
  const [entitlement, setEntitlement] = useState<MeEntitlement | null>(null);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setEntitlement(null);
  }, []);

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl: API_URL,
        getToken: () => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY)),
        onUnauthorized: signOut,
      }),
    [signOut],
  );

  const refreshEntitlement = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    try {
      setEntitlement(await api.me.entitlement());
    } catch {
      // API kapalıysa ücretsiz katman gibi davran; kullanıcıyı oturumdan atma
      setEntitlement((e) => e ?? { tier: 'free', ends_at: null, source: null, ads_enabled: true });
    }
  }, [api]);

  useEffect(() => {
    const stored = localStorage.getItem(USER_KEY);
    if (stored && localStorage.getItem(TOKEN_KEY)) {
      setUser(JSON.parse(stored));
      refreshEntitlement();
    }
    setReady(true);
  }, [refreshEntitlement]);

  const signIn = useCallback(
    (result: AuthResult) => {
      localStorage.setItem(TOKEN_KEY, result.accessToken);
      localStorage.setItem(USER_KEY, JSON.stringify(result.user));
      setUser(result.user);
      refreshEntitlement();
    },
    [refreshEntitlement],
  );

  return (
    <AuthContext.Provider value={{ api, ready, user, entitlement, signIn, signOut, refreshEntitlement }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir');
  return ctx;
}
