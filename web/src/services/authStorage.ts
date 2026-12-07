import type { LoginResponse } from '../types/auth'

const TOKEN_KEY = 'stitchlog.token'
const USER_KEY = 'stitchlog.user'

export const AUTH_SESSION_CLEARED_EVENT = 'stitchlog:session-cleared'

export function getStoredSession(): LoginResponse | null {
  const token = localStorage.getItem(TOKEN_KEY)
  const rawUser = localStorage.getItem(USER_KEY)

  if (!token || !rawUser) return null

  try {
    const user = JSON.parse(rawUser) as LoginResponse['user']
    if (!user.id || !user.name || !user.email) throw new Error('Sessão inválida')
    return { token, user }
  } catch {
    clearStoredSession()
    return null
  }
}

export function storeSession(session: LoginResponse) {
  localStorage.setItem(TOKEN_KEY, session.token)
  localStorage.setItem(USER_KEY, JSON.stringify(session.user))
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function notifySessionCleared() {
  window.dispatchEvent(new Event(AUTH_SESSION_CLEARED_EVENT))
}
