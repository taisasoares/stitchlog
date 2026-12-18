import type { LoginInput, LoginResponse, PublicUser, RegisterInput } from '@web/types/auth';

import { apiClient } from './apiClient';

export async function authenticate(input: LoginInput): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/login', input);
  return response.data;
}

export async function registerAccount(input: RegisterInput): Promise<PublicUser> {
  const response = await apiClient.post<PublicUser>('/users', input);
  return response.data;
}
