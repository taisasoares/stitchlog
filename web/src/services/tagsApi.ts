import type { Tag } from '../types/tag'
import { apiClient } from './apiClient'

export async function listTags(signal?: AbortSignal): Promise<Tag[]> {
  const response = await apiClient.get<Tag[]>('/tags', { signal })
  return response.data
}

export async function createTag(name: string): Promise<Tag> {
  const response = await apiClient.post<Tag>('/tags', { name })
  return response.data
}

export async function listRecipeTags(recipeId: number, signal?: AbortSignal): Promise<Tag[]> {
  const response = await apiClient.get<Tag[]>(`/recipes/${recipeId}/tags`, { signal })
  return response.data
}

export async function updateTag(id: number, name: string): Promise<Tag> {
  return (await apiClient.put<Tag>(`/tags/${id}`, { name })).data
}

export async function deleteTag(id: number): Promise<void> {
  await apiClient.delete(`/tags/${id}`)
}

export async function reorderTags(ids: number[]): Promise<void> {
  await apiClient.put('/tags/order', { ids })
}
