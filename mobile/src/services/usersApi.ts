import type { PublicUser } from '@web/types/auth';

import { apiClient } from './apiClient';

export interface UpdateUserInput {
  name: string;
  email: string;
  password?: string;
  currentPassword?: string;
}

export async function getUser(id: number, signal?: AbortSignal): Promise<PublicUser> {
  return (await apiClient.get<PublicUser>(`/users/${id}`, { signal })).data;
}

export async function updateUserAccount(id: number, input: UpdateUserInput): Promise<PublicUser> {
  return (await apiClient.put<PublicUser>(`/users/${id}`, input)).data;
}

export async function deleteAccount(id: number, currentPassword: string): Promise<void> {
  await apiClient.delete(`/users/${id}`, { data: { currentPassword } });
}
