import type { Recipe } from '@web/types/recipe';

import { apiClient } from './apiClient';

export async function listUserFavorites(userId: number, signal?: AbortSignal): Promise<Recipe[]> {
  const response = await apiClient.get<Recipe[]>(`/users/${userId}/favorites`, { signal });
  return response.data;
}

export async function addFavorite(userId: number, recipeId: number): Promise<void> {
  await apiClient.post(`/users/${userId}/favorites/${recipeId}`);
}

export async function removeFavorite(userId: number, recipeId: number): Promise<void> {
  await apiClient.delete(`/users/${userId}/favorites/${recipeId}`);
}
