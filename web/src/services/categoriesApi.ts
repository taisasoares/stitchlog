import type { Category } from '../types/category'
import { apiClient } from './apiClient'

export async function listCategories(signal?: AbortSignal): Promise<Category[]> {
  const response = await apiClient.get<Category[]>('/categories', { signal })
  return response.data
}

export async function createCategory(name: string): Promise<Category> {
  const response = await apiClient.post<Category>('/categories', { name })
  return response.data
}

export async function updateCategory(id: number, name: string): Promise<Category> {
  return (await apiClient.put<Category>(`/categories/${id}`, { name })).data
}

export async function deleteCategory(id: number): Promise<void> {
  await apiClient.delete(`/categories/${id}`)
}

export async function reorderCategories(ids: number[]): Promise<void> {
  await apiClient.put('/categories/order', { ids })
}
