import type { Page, PageRequest } from '../types/page'
import type { Recipe, RecipeFilters, RecipeSaveInput } from '../types/recipe'
import { apiClient } from './apiClient'

export async function getRecipeImage(recipeId: number, signal?: AbortSignal): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/recipes/${recipeId}/image`, {
    headers: { Accept: 'image/*' },
    responseType: 'blob',
    signal,
  })
  return response.data
}

export async function uploadRecipeImage(
  recipeId: number,
  image: File,
): Promise<{ image_url: string }> {
  const formData = new FormData()
  formData.append('image', image)
  const response = await apiClient.put<{ image_url: string }>(
    `/recipes/${recipeId}/image`,
    formData,
  )
  return response.data
}

export async function deleteRecipeImage(recipeId: number): Promise<void> {
  await apiClient.delete(`/recipes/${recipeId}/image`)
}

export async function listRecipes(
  params: RecipeFilters & PageRequest,
  signal?: AbortSignal,
): Promise<Page<Recipe>> {
  const response = await apiClient.get<Page<Recipe>>('/recipes', { params, signal })
  return response.data
}

export async function getRecipe(id: number, signal?: AbortSignal): Promise<Recipe> {
  const response = await apiClient.get<Recipe>(`/recipes/${id}`, { signal })
  return response.data
}

export async function createRecipe(input: RecipeSaveInput): Promise<Recipe> {
  const response = await apiClient.post<Recipe>('/recipes', input)
  return response.data
}

export async function updateRecipe(id: number, input: RecipeSaveInput): Promise<Recipe> {
  const response = await apiClient.put<Recipe>(`/recipes/${id}`, input)
  return response.data
}

export async function deleteRecipe(id: number): Promise<void> {
  await apiClient.delete(`/recipes/${id}`)
}
