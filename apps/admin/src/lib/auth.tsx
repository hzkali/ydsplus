'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createApiClient, type ApiClient, type AuthResult } from '@ydsplus/shared';

const TOKEN_KEY = 'ydsplus-admin:token';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export type AdminRole =
  | 'super_admin'
  | 'content_editor'
  | 'content_reviewer'
  | 'support'
  | 'moderator'
  | 'marketing'
  | 'org_admin';

export const ROLE_LABELS_TR: Record<AdminRole, string> = {
  super_admin: 'Süper admin',
  content_editor: 'İçerik editörü',
  content_reviewer: 'İçerik onaylayıcı',
  support: 'Destek',
  moderator: 'Moderatör',
  marketing: 'Pazarlama',
  org_admin: 'Kurum yöneticisi',
};

interface Session {
  email: string;
  role: AdminRole;
}

/** Yalnızca arayüzde menüyü göstermek için; yetkiyi her istekte API denetler. */
function decodeRole(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

interface AdminAuth {
  api: ApiClient;
  ready: boolean;
  session: Session | null;
  signIn: (r: AuthResult) => boolean;
  signOut: () => void;
  can: (...roles: AdminRole[]) => boolean;
}

const Ctx = createContext<AdminAuth | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY + ':email');
    setSession(null);
  }, []);

  const api = useMemo(
    () => createApiClient({ baseUrl: API_URL, getToken: () => localStorage.getItem(TOKEN_KEY), onUnauthorized: signOut }),
    [signOut],
  );

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const role = token && decodeRole(token);
    if (token && role && role !== 'user') {
      setSession({ email: localStorage.getItem(TOKEN_KEY + ':email') ?? '', role: role as AdminRole });
    }
    setReady(true);
  }, []);

  const signIn = useCallback((r: AuthResult) => {
    const role = decodeRole(r.accessToken);
    if (!role || role === 'user') return false;
    localStorage.setItem(TOKEN_KEY, r.accessToken);
    localStorage.setItem(TOKEN_KEY + ':email', r.user.email);
    setSession({ email: r.user.email, role: role as AdminRole });
    return true;
  }, []);

  const can = useCallback(
    (...roles: AdminRole[]) => !!session && (session.role === 'super_admin' || roles.includes(session.role)),
    [session],
  );

  return <Ctx.Provider value={{ api, ready, session, signIn, signOut, can }}>{children}</Ctx.Provider>;
}

export function useAdmin(): AdminAuth {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAdmin yalnızca AdminAuthProvider içinde kullanılabilir');
  return ctx;
}
