import axios from 'axios';
import { LOGIN_BLOCK_CODE } from '@web/domain/loginBlock';

import { clearStoredSession, getStoredToken, notifySessionCleared } from './authStorage';

interface ApiErrorResponse {
  error?: { code?: string; message?: string; details?: { retryAfterSeconds?: number } };
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const current = getStoredToken();
    const sent = axios.isAxiosError(error) ? error.config?.headers?.Authorization : undefined;
    if (axios.isAxiosError(error) && error.response?.status === 401 && current && sent === `Bearer ${current}`) {
      await clearStoredSession();
      notifySessionCleared();
    }
    return Promise.reject(error);
  },
);

export function getApiErrorCode(error: unknown): string | undefined {
  return axios.isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.error?.code : undefined;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.error?.message || 'Não foi possível acessar a API.';
  }
  return 'Ocorreu um erro inesperado.';
}

export function getRetryAfterSeconds(error: unknown): number | undefined {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) return undefined;
  const body = error.response?.data?.error;
  const seconds = body?.details?.retryAfterSeconds;
  return body?.code === LOGIN_BLOCK_CODE && typeof seconds === 'number' && seconds > 0 ? seconds : undefined;
}
