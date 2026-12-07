import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { authenticate } from '../services/authApi'
import {
  AUTH_SESSION_CLEARED_EVENT,
  clearStoredSession,
  getStoredSession,
  storeSession,
} from '../services/authStorage'
import type { LoginInput, LoginResponse, PublicUser } from '../types/auth'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<LoginResponse | null>(() => getStoredSession())

  const [expired, setExpired] = useState(false)
  const unsavedRef = useRef(0)

  useEffect(() => {
    const handleSessionCleared = () => {
      if (unsavedRef.current > 0) setExpired(true)
      else setSession(null)
    }
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared)
    return () => window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared)
  }, [])

  const login = useCallback(async (input: LoginInput) => {
    const authenticatedSession = await authenticate(input)
    storeSession(authenticatedSession)
    setSession(authenticatedSession)
    setExpired(false)
  }, [])

  const logout = useCallback(() => {
    clearStoredSession()
    setSession(null)
    setExpired(false)
  }, [])

  const keepWork = useCallback(() => {
    unsavedRef.current += 1
    return () => { unsavedRef.current -= 1 }
  }, [])

  const updateUser = useCallback((user: PublicUser) => {
    const stored = getStoredSession()
    if (!stored || stored.user.id !== user.id) return
    const next = { ...stored, user }
    storeSession(next)
    setSession(next)
  }, [])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    login,
    logout,
    updateUser,
    expired,
    keepWork,
  }), [session, login, logout, updateUser, expired, keepWork])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
