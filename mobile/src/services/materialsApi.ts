import type { Material, RecipeMaterial } from '@web/types/material';

import { apiClient } from './apiClient';

export async function listMaterials(signal?: AbortSignal): Promise<Material[]> {
  return (await apiClient.get<Material[]>('/materials', { signal })).data;
}

export async function listRecipeMaterials(recipeId: number, signal?: AbortSignal): Promise<RecipeMaterial[]> {
  return (await apiClient.get<RecipeMaterial[]>(`/recipes/${recipeId}/materials`, { signal })).data;
}

export async function createMaterial(name: string): Promise<Material> {
  return (await apiClient.post<Material>('/materials', { name })).data;
}

export async function updateMaterial(id: number, name: string): Promise<Material> {
  return (await apiClient.put<Material>(`/materials/${id}`, { name })).data;
}

export async function deleteMaterial(id: number): Promise<void> {
  await apiClient.delete(`/materials/${id}`);
}

export async function reorderMaterials(ids: number[]): Promise<void> {
  await apiClient.put('/materials/order', { ids });
}
