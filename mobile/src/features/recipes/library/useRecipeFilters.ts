import { useMemo, useState } from 'react';
import type { Category } from '@web/types/category';
import type { RecipeDifficulty, RecipeFilters, RecipeSort } from '@web/types/recipe';
import type { Tag } from '@web/types/tag';

export type RecipeFilterKey = 'search' | 'categoryId' | 'difficulty' | 'tagId' | 'favorites' | 'sort';

interface Values {
  search: string;
  categoryId: string;
  difficulty: RecipeDifficulty | '';
  tagId: string;
  favoritesOnly: boolean;
  sort: RecipeSort | '';
}

const empty: Values = { search: '', categoryId: '', difficulty: '', tagId: '', favoritesOnly: false, sort: '' };

export interface ActiveFilter {
  key: Exclude<RecipeFilterKey, 'sort'>;
  label: string;
}

export function useRecipeFilters(categories: Category[], tags: Tag[]) {
  const [values, setValues] = useState<Values>(empty);

  const query = useMemo<RecipeFilters>(() => {
    const next: RecipeFilters = {};
    if (values.search.trim()) next.search = values.search.trim();
    if (values.categoryId) next.categoryId = Number(values.categoryId);
    if (values.difficulty) next.difficulty = values.difficulty;
    if (values.tagId) next.tagId = Number(values.tagId);
    if (values.sort) next.sort = values.sort;
    if (values.favoritesOnly) next.favorites = true;
    return next;
  }, [values]);

  const active: ActiveFilter[] = [];
  if (values.search.trim()) active.push({ key: 'search', label: `Busca: “${values.search.trim()}”` });
  if (values.categoryId) {
    const name = categories.find((category) => String(category.id) === values.categoryId)?.name;
    active.push({ key: 'categoryId', label: `Categoria: ${name ?? `#${values.categoryId}`}` });
  }
  if (values.difficulty) active.push({ key: 'difficulty', label: `Dificuldade: ${values.difficulty}` });
  if (values.tagId) {
    const name = tags.find((tag) => String(tag.id) === values.tagId)?.name;
    active.push({ key: 'tagId', label: `Tag: ${name ?? `#${values.tagId}`}` });
  }
  if (values.favoritesOnly) active.push({ key: 'favorites', label: 'Somente favoritas' });

  function update(key: RecipeFilterKey, value: string) {
    setValues((current) => {
      switch (key) {
        case 'favorites':
          return { ...current, favoritesOnly: value === 'true' };
        case 'difficulty':
          return { ...current, difficulty: value as RecipeDifficulty | '' };
        case 'sort':
          return { ...current, sort: value as RecipeSort | '' };
        default:
          return { ...current, [key]: value };
      }
    });
  }

  const clear = () => setValues((current) => ({ ...empty, sort: current.sort }));

  return { values, query, active, update, clear };
}
