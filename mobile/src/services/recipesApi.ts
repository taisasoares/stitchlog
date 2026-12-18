import type { Page, PageRequest } from '@web/types/page';
import type { Recipe, RecipeFilters, RecipeSaveInput } from '@web/types/recipe';

import { apiClient } from './apiClient';
import { bumpCoverVersion } from './coverVersion';

export async function listRecipes(params: RecipeFilters & PageRequest, signal?: AbortSignal): Promise<Page<Recipe>> {
  const response = await apiClient.get<Page<Recipe>>('/recipes', { params, signal });
  return response.data;
}

export async function getRecipe(id: number, signal?: AbortSignal): Promise<Recipe> {
  const response = await apiClient.get<Recipe>(`/recipes/${id}`, { signal });
  return response.data;
}

export async function deleteRecipe(id: number): Promise<void> {
  await apiClient.delete(`/recipes/${id}`);
}

export interface RecipeImageFile {
  uri: string;
  name: string;
  type: string;
}

export async function createRecipe(input: RecipeSaveInput): Promise<Recipe> {
  return (await apiClient.post<Recipe>('/recipes', input)).data;
}

export async function updateRecipe(id: number, input: RecipeSaveInput): Promise<Recipe> {
  return (await apiClient.put<Recipe>(`/recipes/${id}`, input)).data;
}

export async function uploadRecipeImage(recipeId: number, image: RecipeImageFile): Promise<{ image_url: string }> {
  const formData = new FormData();
  formData.append('image', image as unknown as Blob);
  const response = await apiClient.put<{ image_url: string }>(`/recipes/${recipeId}/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    transformRequest: (data: unknown) => data,
    timeout: 60_000,
  });
  bumpCoverVersion(recipeId);
  return response.data;
}

export async function deleteRecipeImage(recipeId: number): Promise<void> {
  await apiClient.delete(`/recipes/${recipeId}/image`);
  bumpCoverVersion(recipeId);
}
