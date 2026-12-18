import { useSyncExternalStore } from 'react';

const versions = new Map<number, number>();
const listeners = new Set<() => void>();

export function bumpCoverVersion(recipeId: number): void {
  versions.set(recipeId, (versions.get(recipeId) ?? 0) + 1);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCoverVersion(recipeId: number): number {
  return useSyncExternalStore(subscribe, () => versions.get(recipeId) ?? 0);
}
