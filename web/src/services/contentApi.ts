import { toContent, type RecipeContent } from '../domain/recipeContent'
import { apiClient } from './apiClient'

export interface LoadedContent {
  versionId: number | null
  content: RecipeContent
}

export async function getRecipeContent(recipeId: number, signal?: AbortSignal): Promise<LoadedContent> {
  const { data } = await apiClient.get<RecipeContent & { versionId: number | null }>(
    `/recipes/${recipeId}/content`,
    { signal },
  )
  return { versionId: data.versionId, content: toContent(data) }
}
