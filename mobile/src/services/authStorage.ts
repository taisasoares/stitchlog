import * as SecureStore from 'expo-secure-store';
import type { LoginResponse } from '@web/types/auth';

const TOKEN_KEY = 'stitchlog.token';
const USER_KEY = 'stitchlog.user';

let memoryToken: string | null = null;

const listeners = new Set<() => void>();

export function getStoredToken() {
  return memoryToken;
}

export async function loadStoredSession(): Promise<LoginResponse | null> {
  try {
    const [token, rawUser] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY),
    ]);
    if (!token || !rawUser) return null;
    const user = JSON.parse(rawUser) as LoginResponse['user'];
    if (!user.id || !user.name || !user.email) throw new Error('Sessão inválida');
    memoryToken = token;
    return { token, user };
  } catch {
    await clearStoredSession();
    return null;
  }
}

export async function storeSession(session: LoginResponse) {
  memoryToken = session.token;
  await Promise.all([
    SecureStore.setItemAsync(TOKEN_KEY, session.token),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user)),
  ]);
}

export async function clearStoredSession() {
  memoryToken = null;
  try {
    await Promise.all([SecureStore.deleteItemAsync(TOKEN_KEY), SecureStore.deleteItemAsync(USER_KEY)]);
  } catch {
  }
}

export function subscribeSessionCleared(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifySessionCleared() {
  listeners.forEach((listener) => listener());
}
