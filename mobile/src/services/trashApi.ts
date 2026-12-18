import type { TrashedRecipe } from '@web/types/recipe';

import { apiClient } from './apiClient';

export async function listTrashedRecipes(signal?: AbortSignal): Promise<TrashedRecipe[]> {
  return (await apiClient.get<TrashedRecipe[]>('/trash/recipes', { signal })).data;
}

export async function restoreRecipe(id: number): Promise<void> {
  await apiClient.post(`/trash/recipes/${id}/restore`);
}

export async function deleteRecipeForever(id: number): Promise<void> {
  await apiClient.delete(`/trash/recipes/${id}`);
}
