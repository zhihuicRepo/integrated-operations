import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { get, post } from '@/lib/http';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  realName: string;
  roleCode: string;
  dataScope: string;
  customerIds: string[];
}

interface LoginPayload {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

interface RegisterPayload {
  username: string;
  password: string;
  realName?: string;
  email?: string;
  phone?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const TOKEN_KEY = 'ops-access-token';
const REFRESH_KEY = 'ops-refresh-token';
const USER_KEY = 'ops-user';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setReady(true);
      return;
    }
    get<{ user: AuthUser }>('/api/auth/me')
      .then((data) => { if (alive) setUser(data.user); })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);

  const persist = useCallback((data: LoginPayload) => {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    persist(await post<LoginPayload>('/api/auth/login', { username, password }));
  }, [persist]);

  const register = useCallback(async (payload: RegisterPayload) => {
    persist(await post<LoginPayload>('/api/auth/register', payload));
  }, [persist]);

  const logout = useCallback(async () => {
    try { await post('/api/auth/logout'); } catch { /* 本地清理即可 */ }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
