import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createApiClient, type ApiClient, type AuthResult, type MeEntitlement } from '@ydsplus/shared';

const TOKEN_KEY = 'ydsplus_token';
const USER_KEY = 'ydsplus_user';
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

// Token cihazda şifreli depoda (Keychain / Keystore) tutulur; web önizlemesinde localStorage.
const storage = {
  get: (k: string) => (Platform.OS === 'web' ? Promise.resolve(localStorage.getItem(k)) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) =>
    Platform.OS === 'web' ? Promise.resolve(localStorage.setItem(k, v)) : SecureStore.setItemAsync(k, v),
  del: (k: string) => (Platform.OS === 'web' ? Promise.resolve(localStorage.removeItem(k)) : SecureStore.deleteItemAsync(k)),
};

interface AuthState {
  api: ApiClient;
  ready: boolean;
  user: AuthResult['user'] | null;
  entitlement: MeEntitlement | null;
  signIn: (r: AuthResult) => Promise<void>;
  signOut: () => Promise<void>;
  refreshEntitlement: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthResult['user'] | null>(null);
  const [entitlement, setEntitlement] = useState<MeEntitlement | null>(null);

  const signOut = useCallback(async () => {
    await Promise.all([storage.del(TOKEN_KEY), storage.del(USER_KEY)]);
    setToken(null);
    setUser(null);
    setEntitlement(null);
  }, []);

  const api = useMemo(
    () => createApiClient({ baseUrl: API_URL, getToken: () => token, onUnauthorized: () => void signOut() }),
    [token, signOut],
  );

  const refreshEntitlement = useCallback(async () => {
    if (!token) return;
    try {
      setEntitlement(await api.me.entitlement());
    } catch {
      setEntitlement((e) => e ?? { tier: 'free', ends_at: null, source: null, ads_enabled: true });
    }
  }, [api, token]);

  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([storage.get(TOKEN_KEY), storage.get(USER_KEY)]);
      if (t && u) {
        setToken(t);
        setUser(JSON.parse(u));
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    refreshEntitlement();
  }, [refreshEntitlement]);

  const signIn = useCallback(async (r: AuthResult) => {
    await Promise.all([storage.set(TOKEN_KEY, r.accessToken), storage.set(USER_KEY, JSON.stringify(r.user))]);
    setToken(r.accessToken);
    setUser(r.user);
  }, []);

  return (
    <Ctx.Provider value={{ api, ready, user, entitlement, signIn, signOut, refreshEntitlement }}>{children}</Ctx.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir');
  return ctx;
}
