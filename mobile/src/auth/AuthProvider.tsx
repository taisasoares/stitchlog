import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import type { LoginInput, LoginResponse, PublicUser } from '@web/types/auth';

import { authenticate } from '../services/authApi';
import {
  clearStoredSession,
  loadStoredSession,
  storeSession,
  subscribeSessionCleared,
} from '../services/authStorage';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<LoginResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const unsavedRef = useRef(0);
  const sessionRef = useRef<LoginResponse | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  });

  useEffect(() => {
    loadStoredSession().then((stored) => {
      setSession(stored);
      setLoading(false);
    });
  }, []);

  useEffect(
    () =>
      subscribeSessionCleared(() => {
        if (unsavedRef.current > 0) setExpired(true);
        else setSession(null);
      }),
    [],
  );

  const login = useCallback(async (input: LoginInput) => {
    const authenticated = await authenticate(input);
    await storeSession(authenticated);
    setSession(authenticated);
    setExpired(false);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
    setExpired(false);
  }, []);

  const keepWork = useCallback(() => {
    unsavedRef.current += 1;
    return () => {
      unsavedRef.current -= 1;
    };
  }, []);

  const updateUser = useCallback((user: PublicUser) => {
    const current = sessionRef.current;
    if (!current || current.user.id !== user.id) return;
    const next = { ...current, user };
    sessionRef.current = next;
    storeSession(next);
    setSession(next);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      loading,
      login,
      logout,
      updateUser,
      expired,
      keepWork,
    }),
    [session, loading, login, logout, updateUser, expired, keepWork],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
